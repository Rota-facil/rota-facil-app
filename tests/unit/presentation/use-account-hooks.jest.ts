import { describe, expect, it, jest } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";
import type { DriverEntity } from "@/core/entity/driverEntity";
import type { PrefectureEntity } from "@/core/entity/prefectureEntity";
import type { UserEntity } from "@/core/entity/userEntity";
import { DriverService } from "@/core/service/driverService";
import { PrefectureService } from "@/core/service/prefectureService";
import { UserService } from "@/core/service/userService";
import { useDriver } from "@/hooks/useDriver";
import { usePrefecture } from "@/hooks/usePrefecture";
import { useUser } from "@/hooks/useUser";

jest.mock("@/core/service/driverService", () => ({ DriverService: { me: jest.fn() } }));
jest.mock("@/core/service/prefectureService", () => ({
  PrefectureService: {
    getPrefectures: jest.fn(),
    getPrefecture: jest.fn(),
    changeUserPrefecture: jest.fn(),
  },
}));
jest.mock("@/core/service/userService", () => ({
  UserService: {
    me: jest.fn(),
    update: jest.fn(),
    deleteAccount: jest.fn(),
  },
}));
jest.mock("@/hooks/useSessionActions", () => ({
  useSessionActions: () => ({ clearSession: jest.fn() }),
}));
jest.mock("@/errors/handleError", () => ({ handleError: jest.fn() }));

const mockedDriverService = jest.mocked(DriverService);
const mockedPrefectureService = jest.mocked(PrefectureService);
const mockedUserService = jest.mocked(UserService);

describe("hooks de conta e prefeitura", () => {
  beforeEach(() => jest.clearAllMocks());

  it("carrega e atualiza o usuário, preservando o erro em falha", async () => {
    const user = { id: "user-1" } as UserEntity;
    mockedUserService.me.mockResolvedValue(user);
    mockedUserService.update.mockResolvedValue(user);
    const { result } = await renderHook(() => useUser());

    await act(async () => {
      await result.current.loadUser();
      await result.current.updateUser({
        cpf: "12345678901",
        email: "user@example.com",
        name: "Novo nome",
        prefectureId: "prefecture-1",
      });
    });
    expect(result.current.user).toBe(user);

    mockedUserService.me.mockRejectedValue(new Error("Falha de conta"));
    await act(async () => {
      await result.current.loadUser();
    });
    expect(result.current.error).toBe("Falha de conta");
    expect(result.current.isLoading).toBe(false);
  });

  it("só confirma exclusão da conta após o serviço concluir", async () => {
    mockedUserService.deleteAccount.mockResolvedValue(undefined);
    const { result } = await renderHook(() => useUser());

    let response = false;
    await act(async () => {
      response = await result.current.deleteAccount();
    });
    expect(response).toBe(true);
    expect(result.current.user).toBeNull();

    mockedUserService.deleteAccount.mockRejectedValue(new Error("Conta protegida"));
    await act(async () => {
      response = await result.current.deleteAccount();
    });
    expect(response).toBe(false);
    expect(result.current.error).toBe("Conta protegida");
  });

  it("carrega prefeituras, seleciona uma e troca a prefeitura do usuário", async () => {
    const prefecture = { id: "prefecture-1" } as PrefectureEntity;
    mockedPrefectureService.getPrefectures.mockResolvedValue([prefecture]);
    mockedPrefectureService.getPrefecture.mockResolvedValue(prefecture);
    mockedPrefectureService.changeUserPrefecture.mockResolvedValue(undefined);
    const { result } = await renderHook(() => usePrefecture());

    await act(async () => {
      await result.current.loadPrefectures();
      await result.current.loadPrefecture(prefecture.id);
    });
    expect(result.current.prefectures).toEqual([prefecture]);
    expect(result.current.prefecture).toBe(prefecture);

    let response = false;
    await act(async () => {
      response = await result.current.changeUserPrefecture(prefecture.id);
    });
    expect(response).toBe(true);
  });

  it("retorna falso e mensagem quando a troca de prefeitura falha", async () => {
    mockedPrefectureService.changeUserPrefecture.mockRejectedValue(
      new Error("Prefeitura inválida"),
    );
    const { result } = await renderHook(() => usePrefecture());

    let response = true;
    await act(async () => {
      response = await result.current.changeUserPrefecture("prefecture-1");
    });
    expect(response).toBe(false);
    expect(result.current.error).toBe("Prefeitura inválida");
  });

  it("carrega e limpa os dados do motorista", async () => {
    const driver = { id: "driver-1" } as DriverEntity;
    mockedDriverService.me.mockResolvedValue(driver);
    const { result } = await renderHook(() => useDriver());

    await act(async () => {
      await result.current.loadDriver();
    });
    expect(result.current.driver).toBe(driver);

    await act(async () => result.current.clearDriver());
    expect(result.current.driver).toBeNull();
  });
});
