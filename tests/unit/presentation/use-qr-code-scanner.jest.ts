import { describe, expect, it, jest } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";
import { type PermissionResponse, useCameraPermissions } from "expo-camera";
import { QrCodeService } from "@/core/service/qrCodeService";
import { useQrCodeScanner } from "@/hooks/useQrCodeScanner";

jest.mock("expo-camera", () => ({ useCameraPermissions: jest.fn() }));
jest.mock("@/core/service/qrCodeService", () => ({ QrCodeService: { parse: jest.fn() } }));

const mockedUseCameraPermissions = jest.mocked(useCameraPermissions);
const mockedQrCodeService = jest.mocked(QrCodeService);

describe("useQrCodeScanner", () => {
  const grantedPermission = {
    granted: true,
    canAskAgain: true,
    status: "granted",
  } as never;
  const requestPermission = jest.fn<() => Promise<PermissionResponse>>();
  const getPermission = jest.fn<() => Promise<PermissionResponse>>();

  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseCameraPermissions.mockReturnValue([
      grantedPermission,
      requestPermission,
      getPermission,
    ]);
  });

  it("inicia o scanner e processa apenas uma leitura concluída", async () => {
    const result = { type: "trip-check-in", tripId: "trip-1" } as never;
    mockedQrCodeService.parse.mockReturnValue(result);
    const { result: hook } = await renderHook(() => useQrCodeScanner({ expectedTripId: "trip-1" }));

    await act(async () => hook.current.startScan());
    expect(hook.current.isScanning).toBe(true);

    let scanResult: unknown;
    await act(async () => {
      scanResult = hook.current.handleScan({ data: "qr-value" } as never);
    });
    expect(scanResult).toBe(result);
    expect(hook.current.scannerStatus).toBe("success");
    expect(hook.current.result).toBe(result);

    await act(async () => {
      scanResult = hook.current.handleScan({ data: "qr-value" } as never);
    });
    expect(scanResult).toBeNull();
    expect(mockedQrCodeService.parse).toHaveBeenCalledTimes(1);
  });

  it("transforma falha de leitura em erro do scanner", async () => {
    mockedQrCodeService.parse.mockImplementation(() => {
      throw new Error("conteúdo inválido");
    });
    const { result } = await renderHook(() => useQrCodeScanner());

    await act(async () => result.current.startScan());
    await act(async () => result.current.handleScan({ data: "invalid" } as never));

    expect(result.current.scannerStatus).toBe("error");
    expect(result.current.error?.message).toContain("Não foi possível ler");
  });

  it("registra permissão negada e permite resetar o scanner", async () => {
    const deniedPermission = {
      granted: false,
      canAskAgain: false,
      status: "denied",
    } as never;
    requestPermission.mockResolvedValue(deniedPermission);
    mockedUseCameraPermissions.mockReturnValue([null, requestPermission, getPermission]);
    const { result } = await renderHook(() => useQrCodeScanner());

    await act(async () => {
      await result.current.requestPermission();
    });
    expect(result.current.permissionStatus).toBe("checking");
    expect(result.current.scannerStatus).toBe("error");
    expect(result.current.error?.message).toContain("bloqueada");

    await act(async () => result.current.resetScan());
    expect(result.current.scannerStatus).toBe("idle");
    expect(result.current.error).toBeNull();
  });

  it("não inicia nem processa leitura quando está desabilitado", async () => {
    const { result } = await renderHook(() => useQrCodeScanner({ isEnabled: false }));

    await act(async () => result.current.startScan());
    await act(async () => result.current.handleScan({ data: "ignored" } as never));

    expect(result.current.isScanning).toBe(false);
    expect(result.current.scannerStatus).toBe("idle");
    expect(mockedQrCodeService.parse).not.toHaveBeenCalled();
  });

  it("solicita permissão concedida e inicia scanner", async () => {
    requestPermission.mockResolvedValue(grantedPermission);
    const { result } = await renderHook(() => useQrCodeScanner());

    await act(async () => {
      await result.current.requestPermission();
    });

    expect(result.current.isRequestingPermission).toBe(false);
    expect(result.current.scannerStatus).toBe("scanning");
    expect(result.current.error).toBeNull();
  });

  it("trata falha inesperada ao solicitar permissão", async () => {
    requestPermission.mockRejectedValue(new Error("Permissão indisponível"));
    const { result } = await renderHook(() => useQrCodeScanner());

    await act(async () => {
      await result.current.requestPermission();
    });

    expect(result.current.scannerStatus).toBe("error");
    expect(result.current.error?.code).toBe("UNKNOWN");
    expect(result.current.isRequestingPermission).toBe(false);
  });

  it("recusa leitura repetida com outro valor durante processamento concluído", async () => {
    mockedQrCodeService.parse.mockReturnValue({ type: "trip-check-in", tripId: "trip-1" } as never);
    const { result } = await renderHook(() => useQrCodeScanner());

    await act(async () => result.current.startScan());
    await act(async () => result.current.handleScan({ data: "qr-1" } as never));
    await act(async () => result.current.resetScan());
    await act(async () => result.current.handleScan({ data: "qr-2" } as never));

    expect(mockedQrCodeService.parse).toHaveBeenCalledTimes(2);
    expect(result.current.scannerStatus).toBe("success");
  });
});
