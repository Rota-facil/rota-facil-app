import { describe, expect, it, jest } from "@jest/globals";
import { AuthService } from "@/core/service/authService";
import { STORAGE_KEYS, StorageService } from "@/core/service/storageService";
import { AuthRequest } from "@/http/request/authRequest";

jest.mock("@/http/request/authRequest", () => ({
  AuthRequest: {
    login: jest.fn(),
    logout: jest.fn(),
  },
}));

jest.mock("@/core/service/storageService", () => ({
  STORAGE_KEYS: {
    AUTH_TOKEN: "auth_token",
    FIRST_ACCESS: "first_access",
  },
  StorageService: {
    get: jest.fn(),
    save: jest.fn(),
    clear: jest.fn(),
  },
}));

const loginRequest = jest.mocked(AuthRequest.login);
const logoutRequest = jest.mocked(AuthRequest.logout);
const getStorage = jest.mocked(StorageService.get);
const saveStorage = jest.mocked(StorageService.save);
const clearStorage = jest.mocked(StorageService.clear);

describe("Serviço de autenticação", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("normaliza e persiste o token recebido no login", async () => {
    loginRequest.mockResolvedValue({ accessToken: "Bearer token-de-teste" });
    saveStorage.mockResolvedValue(undefined);

    await expect(
      AuthService.login({ email: "aluno@example.com", password: "senha-segura" }),
    ).resolves.toEqual({ accessToken: "token-de-teste" });

    expect(loginRequest).toHaveBeenCalledWith({
      email: "aluno@example.com",
      password: "senha-segura",
    });
    expect(saveStorage).toHaveBeenNthCalledWith(1, STORAGE_KEYS.AUTH_TOKEN, "token-de-teste");
    expect(saveStorage).toHaveBeenNthCalledWith(2, STORAGE_KEYS.FIRST_ACCESS, false);
  });

  it("envia o token normalizado ao sair e limpa a sessão", async () => {
    getStorage.mockResolvedValue("Bearer token-de-teste");
    logoutRequest.mockResolvedValue(undefined);
    clearStorage.mockResolvedValue(undefined);

    await AuthService.logout();

    expect(logoutRequest).toHaveBeenCalledWith("token-de-teste");
    expect(clearStorage).toHaveBeenCalledTimes(1);
  });

  it("limpa a sessão mesmo quando o logout remoto falha", async () => {
    getStorage.mockResolvedValue("token-de-teste");
    logoutRequest.mockRejectedValue(new Error("falha de rede"));
    clearStorage.mockResolvedValue(undefined);

    await expect(AuthService.logout()).rejects.toThrow("falha de rede");
    expect(clearStorage).toHaveBeenCalledTimes(1);
  });

  it("limpa a sessão local sem chamar o backend", async () => {
    clearStorage.mockResolvedValue(undefined);

    await AuthService.clearLocalSession();

    expect(clearStorage).toHaveBeenCalledTimes(1);
    expect(logoutRequest).not.toHaveBeenCalled();
  });

  it("não chama o backend quando não existe token persistido", async () => {
    getStorage.mockResolvedValue(null);
    clearStorage.mockResolvedValue(undefined);

    await AuthService.logout();

    expect(logoutRequest).not.toHaveBeenCalled();
    expect(clearStorage).toHaveBeenCalledTimes(1);
  });
});
