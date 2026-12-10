import { describe, expect, it, jest } from "@jest/globals";
import { waitFor } from "@testing-library/react-native";
import { AuthService } from "@/core/service/authService";
import { HttpServerError, SoftError } from "@/errors/errors";
import { handleError } from "@/errors/handleError";
import { notifySessionExpired } from "@/errors/sessionExpirationHandler";
import { logError, showError } from "@/errors/showError";

jest.mock("@/core/service/authService", () => ({
  AuthService: {
    clearLocalSession: jest.fn(),
  },
}));

jest.mock("@/errors/sessionExpirationHandler", () => ({
  notifySessionExpired: jest.fn(),
}));

jest.mock("@/errors/showError", () => ({
  logError: jest.fn(),
  showError: jest.fn(),
}));

const clearLocalSession = jest.mocked(AuthService.clearLocalSession);
const mockedNotifySessionExpired = jest.mocked(notifySessionExpired);
const mockedLogError = jest.mocked(logError);
const mockedShowError = jest.mocked(showError);

describe("Tratamento central de erros", () => {
  it("exibe uma mensagem textual sem registrar erro técnico", () => {
    handleError("Não foi possível concluir a operação.");

    expect(mockedShowError).toHaveBeenCalledWith("Não foi possível concluir a operação.");
    expect(mockedLogError).not.toHaveBeenCalled();
  });

  it("registra um Error desconhecido sem exibir detalhes técnicos", () => {
    const error = new Error("Falha interna");

    handleError(error);

    expect(mockedLogError).toHaveBeenCalledWith("Falha interna");
    expect(mockedShowError).not.toHaveBeenCalled();
  });

  it("delega erros de domínio para o comportamento público do erro", () => {
    handleError(new SoftError("Arquivo inválido."));

    expect(mockedShowError).toHaveBeenCalledWith("Arquivo inválido.");
    expect(mockedLogError).not.toHaveBeenCalled();
  });

  it("limpa a sessão e notifica o boundary quando o 401 exige expiração", async () => {
    clearLocalSession.mockResolvedValue(undefined);
    mockedNotifySessionExpired.mockResolvedValue(undefined);

    handleError(new HttpServerError("Sessão expirada.", 401, true));

    await waitFor(() => {
      expect(clearLocalSession).toHaveBeenCalledTimes(1);
      expect(mockedNotifySessionExpired).toHaveBeenCalledTimes(1);
    });
    expect(mockedShowError).toHaveBeenCalledWith("Sessão expirada.");
  });

  it("não limpa a sessão para um 401 que não exige expiração", () => {
    handleError(new HttpServerError("Acesso negado.", 401));

    expect(mockedShowError).toHaveBeenCalledWith("Acesso negado.");
    expect(clearLocalSession).not.toHaveBeenCalled();
    expect(mockedNotifySessionExpired).not.toHaveBeenCalled();
  });
});
