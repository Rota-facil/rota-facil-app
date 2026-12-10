import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { Linking } from "react-native";

const mockBack = jest.fn();
const mockStartScan = jest.fn();
const mockRequestPermission = jest.fn();
const mockResetScan = jest.fn();
const mockHandleScan = jest.fn();

jest.mock("@expo/vector-icons", () => ({ MaterialIcons: () => null }));
jest.mock("@react-navigation/native", () => ({ useIsFocused: () => true }));
jest.mock("expo-router", () => ({ useRouter: () => ({ back: mockBack }) }));
jest.mock("@/hooks/useQrCodeScanner", () => ({ useQrCodeScanner: jest.fn() }));
jest.mock("@/presentation/shared/components/atoms/systemButton", () => {
  const { Pressable, Text } = require("react-native");
  return {
    SystemButton: ({ onPress, title }: { onPress: () => void; title: string }) => (
      <Pressable onPress={onPress}>
        <Text>{title}</Text>
      </Pressable>
    ),
  };
});
jest.mock("@/presentation/shared/components/organisms/qrCodeScannerView", () => ({
  QrCodeScannerView: ({ onScan }: { onScan: (value: string) => void }) => {
    const { Pressable, Text } = require("react-native");
    return (
      <Pressable onPress={() => onScan("qr-value")}>
        <Text>camera</Text>
      </Pressable>
    );
  },
}));

import { useQrCodeScanner } from "@/hooks/useQrCodeScanner";
import { QrCodeScannerScreen } from "@/presentation/shared/screens/QrCodeScannerScreen";

const mockedScanner = jest.mocked(useQrCodeScanner);
const baseScanner = {
  error: null,
  handleScan: mockHandleScan,
  isProcessing: false,
  isRequestingPermission: false,
  isScanning: true,
  permissionStatus: "granted" as const,
  requestPermission: mockRequestPermission,
  resetScan: mockResetScan,
  result: null,
  scannerStatus: "idle" as const,
  startScan: mockStartScan,
} as unknown as ReturnType<typeof useQrCodeScanner>;

describe("QrCodeScannerScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedScanner.mockReturnValue(baseScanner);
  });

  it("exibe câmera, volta e encaminha uma leitura para o hook", async () => {
    const view = await render(
      <QrCodeScannerScreen expectedTripId="trip-1" expectedType="trip-check-in" />,
    );
    expect(view.getByText("camera")).toBeTruthy();
    await fireEvent.press(view.getByLabelText("Voltar"));
    await fireEvent.press(view.getByText("camera"));
    expect(mockBack).toHaveBeenCalled();
    expect(mockHandleScan).toHaveBeenCalledWith("qr-value");
  });

  it("exibe permissão pendente e bloqueada", async () => {
    mockedScanner.mockReturnValue({ ...baseScanner, permissionStatus: "undetermined" });
    const pending = await render(<QrCodeScannerScreen />);
    await fireEvent.press(pending.getByText("Permitir acesso"));
    expect(mockRequestPermission).toHaveBeenCalled();
    mockedScanner.mockReturnValue({ ...baseScanner, permissionStatus: "blocked" });
    const blocked = await render(<QrCodeScannerScreen />);
    expect(blocked.getByText("Acesso a camera bloqueado")).toBeTruthy();
    const openSettings = jest.spyOn(Linking, "openSettings").mockResolvedValue(undefined);
    await fireEvent.press(blocked.getByText("Abrir configuracoes"));
    expect(openSettings).toHaveBeenCalled();
    openSettings.mockRestore();
  });

  it("exibe erro recuperável e sucesso de leitura", async () => {
    mockedScanner.mockReturnValue({
      ...baseScanner,
      error: { code: "EMPTY_CONTENT" } as never,
      scannerStatus: "error",
    });
    const error = await render(<QrCodeScannerScreen />);
    expect(error.getByText("QR Code vazio")).toBeTruthy();
    await fireEvent.press(error.getByText("Tentar novamente"));
    expect(mockResetScan).toHaveBeenCalled();
    mockedScanner.mockReturnValue({
      ...baseScanner,
      result: { tripId: "trip-1", type: "TRIP_CHECK_IN" } as never,
    });
    const success = await render(<QrCodeScannerScreen successTitle="Sucesso" />);
    expect(success.getByText("Sucesso")).toBeTruthy();
  });

  it("representa verificação de permissão, processamento e falha do callback", async () => {
    mockedScanner.mockReturnValue({ ...baseScanner, permissionStatus: "checking" });
    const checking = await render(<QrCodeScannerScreen />);
    expect(checking.getByText("Preparando a camera")).toBeTruthy();

    mockedScanner.mockReturnValue({
      ...baseScanner,
      isProcessing: true,
      result: { tripId: "trip-1" } as never,
    });
    const processing = await render(<QrCodeScannerScreen />);
    expect(processing.getByText("Verificando QR Code...")).toBeTruthy();

    mockedScanner.mockReturnValue({ ...baseScanner, result: { tripId: "trip-1" } as never });
    const failed = await render(<QrCodeScannerScreen onResult={() => false} />);
    await waitFor(() => expect(failed.getByText("Não foi possível registrar")).toBeTruthy());
  });
});
