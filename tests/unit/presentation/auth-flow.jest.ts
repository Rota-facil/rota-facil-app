import { describe, expect, it, jest } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";

jest.mock("expo-linking", () => ({
  createURL: jest.fn(() => "rotafacil://auth"),
}));

jest.mock("expo-router", () => ({
  router: { replace: jest.fn() },
}));

jest.mock("expo-web-browser", () => ({
  maybeCompleteAuthSession: jest.fn(),
  openAuthSessionAsync: jest.fn(),
}));

jest.mock("@/core/service/authService", () => ({
  AuthService: {
    clearLocalSession: jest.fn(),
    completeGoogleRegistration: jest.fn(),
    getGoogleStudentAuthUrl: jest.fn(),
    google: jest.fn(),
    login: jest.fn(),
    logout: jest.fn(),
    register: jest.fn(),
  },
}));

jest.mock("@/errors/handleError", () => ({
  handleError: jest.fn(),
}));

jest.mock("@/hooks/useSessionActions", () => ({
  useSessionActions: jest.fn(),
}));

import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { AuthService } from "@/core/service/authService";
import { useAuth } from "@/hooks/useAuth";
import { useSessionActions } from "@/hooks/useSessionActions";

const mockedAuthService = jest.mocked(AuthService);
const mockedWebBrowser = jest.mocked(WebBrowser);
const mockedUseSessionActions = jest.mocked(useSessionActions);
const mockRouterReplace = jest.mocked(router.replace);
const mockApplySession = jest.fn();
const mockClearSession = jest.fn();

describe("fluxos de autenticação", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseSessionActions.mockReturnValue({
      applySession: mockApplySession,
      clearSession: mockClearSession,
      refreshSession: async () => {},
    });
  });

  it("mantém o loading enquanto a tela é substituída após o login", async () => {
    mockedAuthService.login.mockResolvedValue({ accessToken: "token-de-teste" });

    const { result } = await renderHook(() => useAuth());

    await act(async () => {
      await result.current.login({ email: "aluno@example.com", password: "senha-segura" });
    });

    expect(result.current.isLoading).toBe(true);
    expect(mockApplySession).toHaveBeenCalledWith("token-de-teste", false);
  });

  it("mantém o loading enquanto a tela é substituída após o cadastro", async () => {
    mockedAuthService.register.mockResolvedValue({ accessToken: "token-de-teste" });

    const { result } = await renderHook(() => useAuth());

    await act(async () => {
      await result.current.register({
        cpf: "12345678909",
        email: "aluno@example.com",
        name: "Aluno de teste",
        password: "senha-segura",
        prefectureId: "prefeitura-1",
      });
    });

    expect(result.current.isLoading).toBe(true);
    expect(mockApplySession).toHaveBeenCalledWith("token-de-teste", false);
  });

  it("mantém o loading enquanto a tela é substituída após login Google", async () => {
    mockedAuthService.getGoogleStudentAuthUrl.mockReturnValue("https://api.example.com/google");
    mockedWebBrowser.openAuthSessionAsync.mockResolvedValue({
      type: "success",
      url: "rotafacil://auth/oauth2/callback?token=token-de-teste",
    });
    mockedAuthService.google.mockResolvedValue({
      accessToken: "token-de-teste",
      type: "authenticated",
    });

    const { result } = await renderHook(() => useAuth());

    await act(async () => {
      await result.current.loginWithGoogle();
    });

    expect(result.current.isLoading).toBe(true);
  });

  it("mantém o loading enquanto a tela é substituída pela conclusão do cadastro Google", async () => {
    mockedAuthService.getGoogleStudentAuthUrl.mockReturnValue("https://api.example.com/google");
    mockedWebBrowser.openAuthSessionAsync.mockResolvedValue({
      type: "success",
      url: "rotafacil://auth/complete-login?token=pending-token",
    });
    mockedAuthService.google.mockResolvedValue({
      pendingToken: "pending-token",
      type: "registrationRequired",
    });

    const { result } = await renderHook(() => useAuth());

    await act(async () => {
      await result.current.loginWithGoogle();
    });

    expect(result.current.isLoading).toBe(true);
  });

  it("mantém o loading enquanto a tela é substituída após concluir o cadastro Google", async () => {
    mockedAuthService.completeGoogleRegistration.mockResolvedValue({
      accessToken: "token-de-teste",
    });

    const { result } = await renderHook(() => useAuth());

    await act(async () => {
      await result.current.completeGoogleRegistration("pending-token", {
        cpf: "12345678909",
        prefectureId: "prefeitura-1",
      });
    });

    expect(result.current.isLoading).toBe(true);
  });

  it("encerra loading e exibe erro quando login falha", async () => {
    mockedAuthService.login.mockRejectedValue(new Error("Credenciais inválidas"));
    const { result } = await renderHook(() => useAuth());

    await act(async () => {
      await result.current.login({ email: "aluno@example.com", password: "senha-segura" });
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.messageError).toBe("Credenciais inválidas");
  });

  it("não navega quando o login retorna token vazio", async () => {
    mockedAuthService.login.mockResolvedValue({ accessToken: "" });
    const { result } = await renderHook(() => useAuth());

    await act(async () => {
      await result.current.login({ email: "aluno@example.com", password: "senha-segura" });
    });

    expect(result.current.isLoading).toBe(false);
    expect(mockRouterReplace).not.toHaveBeenCalled();
  });

  it("preserva o resultado de cancelamento do login Google", async () => {
    mockedAuthService.getGoogleStudentAuthUrl.mockReturnValue("https://api.example.com/google");
    mockedWebBrowser.openAuthSessionAsync.mockResolvedValue({
      type: "cancel" as WebBrowser.WebBrowserResultType,
    });
    const { result } = await renderHook(() => useAuth());

    await act(async () => {
      await result.current.loginWithGoogle();
    });

    expect(result.current.googleLoginResult).toEqual({ type: "cancelled" });
    expect(result.current.isLoading).toBe(false);
  });

  it("encerra logout mesmo quando o serviço falha", async () => {
    mockedAuthService.logout.mockRejectedValue(new Error("Falha de sessão"));
    const { result } = await renderHook(() => useAuth());

    await act(async () => {
      await result.current.logout();
    });

    expect(mockClearSession).toHaveBeenCalledTimes(1);
    expect(mockRouterReplace).toHaveBeenCalledWith("/(auth)/login");
    expect(result.current.isLoading).toBe(false);
  });
});
