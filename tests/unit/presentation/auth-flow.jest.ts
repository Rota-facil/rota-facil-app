import { describe, expect, it, jest } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";

const mockRouterReplace = jest.fn();

jest.mock("expo-linking", () => ({
  createURL: jest.fn(() => "rotafacil://auth"),
}));

jest.mock("expo-router", () => ({
  router: { replace: mockRouterReplace },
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

import * as WebBrowser from "expo-web-browser";
import { AuthService } from "@/core/service/authService";
import { useAuth } from "@/hooks/useAuth";
import { useSessionActions } from "@/hooks/useSessionActions";

const mockedAuthService = jest.mocked(AuthService);
const mockedWebBrowser = jest.mocked(WebBrowser);
const mockedUseSessionActions = jest.mocked(useSessionActions);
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
});
