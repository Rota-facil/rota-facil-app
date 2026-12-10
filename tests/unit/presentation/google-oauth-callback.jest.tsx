import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, waitFor } from "@testing-library/react-native";

jest.mock("expo-router", () => ({
  router: { replace: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));
jest.mock("@/core/service/authService", () => ({ AuthService: { google: jest.fn() } }));
jest.mock("@/hooks/useSessionActions", () => ({
  useSessionActions: () => ({ applySession: jest.fn() }),
}));
jest.mock("@/errors/handleError", () => ({ handleError: jest.fn() }));

import { router, useLocalSearchParams } from "expo-router";
import GoogleOAuthCallbackPage from "@/app/oauth2/callback";
import { AuthService } from "@/core/service/authService";
import { handleError } from "@/errors/handleError";

const mockReplace = jest.mocked(router.replace);
const mockParams = jest.mocked(useLocalSearchParams);
const mockGoogle = jest.mocked(AuthService.google);
const mockHandleError = jest.mocked(handleError);

describe("GoogleOAuthCallbackPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams.mockReturnValue({ token: "token-123" });
  });

  it("aplica sessão autenticada e navega para a área privada", async () => {
    mockGoogle.mockResolvedValue({ accessToken: "access-token", type: "authenticated" });
    await render(<GoogleOAuthCallbackPage />);
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/(private)"));
  });

  it("encaminha cadastro pendente e trata cancelamento", async () => {
    mockGoogle.mockResolvedValue({ pendingToken: "pending token", type: "registrationRequired" });
    await render(<GoogleOAuthCallbackPage />);
    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith("/(auth)/complete-login?pendingToken=pending+token"),
    );
    mockReplace.mockClear();
    mockParams.mockReturnValue({ token: "token-123" });
    mockGoogle.mockResolvedValue({ type: "cancelled" });
    await render(<GoogleOAuthCallbackPage />);
    await waitFor(() => expect(mockGoogle).toHaveBeenCalledTimes(2));
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("exibe erro para token ausente e falha técnica", async () => {
    mockParams.mockReturnValue({});
    const missing = await render(<GoogleOAuthCallbackPage />);
    expect(
      missing.getByText("O retorno do login Google não informou um token válido."),
    ).toBeTruthy();
    await fireEvent.press(missing.getByText("Voltar ao login"));
    expect(mockReplace).toHaveBeenCalledWith("/(auth)/login");
    mockParams.mockReturnValue({ token: "token-123" });
    mockGoogle.mockRejectedValue(new Error("Falha OAuth"));
    const failed = await render(<GoogleOAuthCallbackPage />);
    await waitFor(() => expect(failed.getByText("Falha OAuth")).toBeTruthy());
    expect(mockHandleError).toHaveBeenCalled();
  });
});
