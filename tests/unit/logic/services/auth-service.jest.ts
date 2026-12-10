import { describe, expect, it, jest } from "@jest/globals";
import { AuthService } from "@/core/service/authService";
import { STORAGE_KEYS, StorageService } from "@/core/service/storageService";
import { AuthRequest } from "@/http/request/authRequest";

jest.mock("@/http/request/authRequest", () => ({
  AuthRequest: {
    register: jest.fn(),
    login: jest.fn(),
    logout: jest.fn(),
    getGoogleStudentAuthUrl: jest.fn(),
    completeGoogleRegistration: jest.fn(),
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
const registerRequest = jest.mocked(AuthRequest.register);
const logoutRequest = jest.mocked(AuthRequest.logout);
const googleAuthUrlRequest = jest.mocked(AuthRequest.getGoogleStudentAuthUrl);
const completeGoogleRequest = jest.mocked(AuthRequest.completeGoogleRegistration);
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

  it("registra usuário, normaliza o token e marca primeiro acesso como concluído", async () => {
    registerRequest.mockResolvedValue({ accessToken: "Bearer token-cadastro" });
    saveStorage.mockResolvedValue(undefined);

    await expect(
      AuthService.register({
        cpf: "12345678901",
        email: "aluno@example.com",
        name: "Aluno",
        password: "senha-segura",
        prefectureId: "prefecture-1",
      }),
    ).resolves.toEqual({ accessToken: "token-cadastro" });
    expect(saveStorage).toHaveBeenNthCalledWith(1, STORAGE_KEYS.AUTH_TOKEN, "token-cadastro");
    expect(saveStorage).toHaveBeenNthCalledWith(2, STORAGE_KEYS.FIRST_ACCESS, false);
  });

  it("valida a URL de autenticação Google e rejeita configuração inválida", () => {
    googleAuthUrlRequest.mockReturnValue("https://api.example.com/oauth2/authorization/google");
    expect(AuthService.getGoogleStudentAuthUrl()).toContain("https://");

    googleAuthUrlRequest.mockReturnValue("/oauth2/authorization/google");
    expect(() => AuthService.getGoogleStudentAuthUrl()).toThrow(
      "URL da API não configurada para login Google.",
    );
  });

  it("persiste login Google autenticado e preserva cadastro pendente", async () => {
    saveStorage.mockResolvedValue(undefined);

    await expect(
      AuthService.google("rotafacil://auth/oauth2/callback?token=Bearer%20google-token"),
    ).resolves.toEqual({
      type: "authenticated",
      accessToken: "google-token",
    });
    expect(saveStorage).toHaveBeenCalledWith(STORAGE_KEYS.AUTH_TOKEN, "google-token");
    expect(saveStorage).toHaveBeenCalledWith(STORAGE_KEYS.FIRST_ACCESS, false);

    await expect(
      AuthService.google("rotafacil://auth/complete-login?token=pending-token"),
    ).resolves.toEqual({
      type: "registrationRequired",
      pendingToken: "pending-token",
    });
  });

  it("conclui cadastro Google, persiste sessão e normaliza token", async () => {
    completeGoogleRequest.mockResolvedValue({ accessToken: "Bearer completed-token" });
    saveStorage.mockResolvedValue(undefined);

    await expect(
      AuthService.completeGoogleRegistration("pending-token", {
        cpf: "12345678901",
        prefectureId: "prefecture-1",
      }),
    ).resolves.toEqual({ accessToken: "completed-token" });
    expect(completeGoogleRequest).toHaveBeenCalledWith("pending-token", expect.any(Object));
    expect(saveStorage).toHaveBeenCalledWith(STORAGE_KEYS.FIRST_ACCESS, false);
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
