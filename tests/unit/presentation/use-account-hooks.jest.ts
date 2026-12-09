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
const mockedClearSession = jest.fn();
const mockedHandleError = jest.fn();

jest.mock("@/hooks/useSessionActions", () => ({
  useSessionActions: () => ({ clearSession: mockedClearSession }),
}));
jest.mock("@/errors/handleError", () => ({
  handleError: (error: unknown) => mockedHandleError(error),
}));

const mockedDriverService = jest.mocked(DriverService);
const mockedPrefectureService = jest.mocked(PrefectureService);
const mockedUserService = jest.mocked(UserService);

describe("hooks de conta e prefeitura", () => {
  beforeEach(() => jest.clearAllMocks());

  it("mantém loading durante carregamento pendente e finaliza ao receber usuário", async () => {
    let resolveUser: ((value: UserEntity) => void) | undefined;
    mockedUserService.me.mockReturnValue(
      new Promise((resolve) => {
        resolveUser = resolve;
      }),
    );
    const { result } = await renderHook(() => useUser());

    let request: Promise<UserEntity | null> | undefined;
    await act(async () => {
      request = result.current.loadUser();
    });
    expect(result.current.isLoading).toBe(true);

    await act(async () => {
      resolveUser?.({ id: "user-1" } as UserEntity);
      await request;
    });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.user).toEqual({ id: "user-1" });
  });

  it("carrega e atualiza o usuário, preservando o erro em falha", async () => {
    const user = { id: "user-1" } as UserEntity;
    const updatedUser = { id: "user-2" } as UserEntity;
    mockedUserService.me.mockResolvedValue(user);
    mockedUserService.update.mockResolvedValue(updatedUser);
    const { result } = await renderHook(() => useUser());

    expect(result.current.isLoading).toBe(false);

    await act(async () => {
      await result.current.loadUser();
      await result.current.updateUser({
        cpf: "12345678901",
        email: "user@example.com",
        name: "Novo nome",
        prefectureId: "prefecture-1",
      });
    });
    expect(result.current.user).toBe(updatedUser);

    mockedUserService.me.mockRejectedValue(new Error("Falha de conta"));
    await act(async () => {
      await result.current.loadUser();
    });
    expect(result.current.error).toBe("Falha de conta");
    expect(result.current.isLoading).toBe(false);

    mockedUserService.me.mockResolvedValue(user);
    await act(async () => {
      await result.current.loadUser();
    });
    expect(result.current.user).toBe(user);
    expect(result.current.error).toBeNull();

    mockedUserService.me.mockRejectedValue({ status: 503 });
    await act(async () => {
      await result.current.loadUser();
    });
    expect(result.current.error).toBe("Não foi possível executar a ação do usuário.");
    expect(mockedHandleError).toHaveBeenCalledWith({ status: 503 });
  });

  it("mantém loading durante atualização pendente e expõe falha de atualização", async () => {
    const updatedUser = { id: "user-2" } as UserEntity;
    let resolveUpdate: ((value: UserEntity) => void) | undefined;
    mockedUserService.update.mockReturnValue(
      new Promise((resolve) => {
        resolveUpdate = resolve;
      }),
    );
    const { result } = await renderHook(() => useUser());

    let request: Promise<UserEntity | null> | undefined;
    await act(async () => {
      request = result.current.updateUser({
        cpf: "12345678901",
        email: "user@example.com",
        name: "Novo nome",
        prefectureId: "prefecture-1",
      });
    });
    expect(result.current.isLoading).toBe(true);

    await act(async () => {
      resolveUpdate?.({ id: "user-1" } as UserEntity);
      await request;
    });
    expect(result.current.isLoading).toBe(false);

    mockedUserService.update.mockRejectedValue(new Error("Falha na atualização"));
    await act(async () => {
      await result.current.updateUser({
        cpf: "12345678901",
        email: "user@example.com",
        name: "Nome inválido",
        prefectureId: "prefecture-1",
      });
    });
    expect(result.current.error).toBe("Falha na atualização");
    expect(result.current.isLoading).toBe(false);

    mockedUserService.update.mockResolvedValue(updatedUser);
    await act(async () => {
      await result.current.updateUser({
        cpf: "12345678901",
        email: "user@example.com",
        name: "Nome corrigido",
        prefectureId: "prefecture-1",
      });
    });
    expect(result.current.user).toBe(updatedUser);
    expect(result.current.error).toBeNull();

    mockedUserService.update.mockRejectedValue({ status: 503 });
    await act(async () => {
      await result.current.updateUser({
        cpf: "12345678901",
        email: "user@example.com",
        name: "Nome indisponível",
        prefectureId: "prefecture-1",
      });
    });
    expect(result.current.error).toBe("Não foi possível executar a ação do usuário.");
    expect(mockedHandleError).toHaveBeenCalledWith({ status: 503 });
  });

  it("só confirma exclusão da conta após o serviço concluir", async () => {
    const user = { id: "user-1" } as UserEntity;
    mockedUserService.me.mockResolvedValue(user);
    mockedUserService.deleteAccount.mockResolvedValue(undefined);
    const { result } = await renderHook(() => useUser());

    await act(async () => {
      await result.current.loadUser();
    });
    mockedUserService.update.mockRejectedValue(new Error("Erro anterior"));
    await act(async () => {
      await result.current.updateUser({
        cpf: "12345678901",
        email: "user@example.com",
        name: "Nome inválido",
        prefectureId: "prefecture-1",
      });
    });

    let response = false;
    await act(async () => {
      response = await result.current.deleteAccount();
    });
    expect(response).toBe(true);
    expect(result.current.user).toBeNull();
    expect(result.current.error).toBeNull();
    expect(mockedClearSession).toHaveBeenCalledTimes(1);

    mockedUserService.deleteAccount.mockRejectedValue(new Error("Conta protegida"));
    await act(async () => {
      response = await result.current.deleteAccount();
    });
    expect(response).toBe(false);
    expect(result.current.error).toBe("Conta protegida");

    mockedUserService.deleteAccount.mockRejectedValue({ status: 503 });
    await act(async () => {
      response = await result.current.deleteAccount();
    });
    expect(response).toBe(false);
    expect(result.current.error).toBe("Não foi possível executar a ação do usuário.");
    expect(mockedHandleError).toHaveBeenCalledWith({ status: 503 });
  });

  it("limpa usuário e erro ao solicitar clearUser", async () => {
    const user = { id: "user-1" } as UserEntity;
    mockedUserService.me.mockResolvedValue(user);
    const { result } = await renderHook(() => useUser());

    await act(async () => {
      await result.current.loadUser();
    });
    expect(result.current.user).toBe(user);

    mockedUserService.update.mockRejectedValue(new Error("Erro anterior"));
    await act(async () => {
      await result.current.updateUser({
        cpf: "12345678901",
        email: "user@example.com",
        name: "Nome inválido",
        prefectureId: "prefecture-1",
      });
    });
    expect(result.current.error).toBe("Erro anterior");

    await act(async () => result.current.clearUser());
    expect(result.current.user).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("mantém loading durante exclusão pendente e finaliza após confirmação", async () => {
    let resolveDelete: (() => void) | undefined;
    mockedUserService.deleteAccount.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveDelete = resolve;
      }),
    );
    const { result } = await renderHook(() => useUser());

    let request: Promise<boolean> | undefined;
    await act(async () => {
      request = result.current.deleteAccount();
    });
    expect(result.current.isLoading).toBe(true);

    await act(async () => {
      resolveDelete?.();
      await request;
    });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.user).toBeNull();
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
