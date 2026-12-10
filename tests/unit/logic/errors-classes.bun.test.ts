import { describe, expect, it } from "bun:test";
import {
  BackgroundError,
  HttpClientError,
  HttpServerError,
  LocationTrackingError,
  QrCodeError,
  SoftError,
  StorageError,
} from "@/errors/errors";

describe("Erros de aplicação", () => {
  it("preserva tipo, status e política de expiração do erro HTTP", () => {
    const error = new HttpServerError("Sessão expirada", 401, true);

    expect(error.name).toBe("HttpServerError");
    expect(error.status).toBe(401);
    expect(error.shouldExpireSession).toBe(true);
  });

  it("expõe códigos dos erros de QR Code e localização", () => {
    const qrError = new QrCodeError("INVALID_IDENTIFIER", "QR inválido");
    const locationError = new LocationTrackingError("SERVICES_DISABLED", "GPS desligado");

    expect(qrError.name).toBe("QrCodeError");
    expect(qrError.code).toBe("INVALID_IDENTIFIER");
    expect(locationError.name).toBe("LocationTrackingError");
    expect(locationError.code).toBe("SERVICES_DISABLED");
  });

  it("executa os handlers públicos de logging e mensagem", () => {
    const messages: string[] = [];
    const originalConsoleError = console.error;
    console.error = (message: unknown) => messages.push(String(message));

    try {
      new HttpServerError("servidor", 500).handleError();
      new HttpClientError("cliente").handleError();
      new SoftError("suave").handleError();
      new BackgroundError("background").handleError();
      new StorageError("storage").handleError();
    } finally {
      console.error = originalConsoleError;
    }

    expect(messages).toEqual(["servidor", "cliente", "cliente", "suave", "background", "storage"]);
  });
});
