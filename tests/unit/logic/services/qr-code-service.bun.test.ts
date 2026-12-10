import { describe, expect, it } from "bun:test";
import { QrCodeService } from "@/core/service/qrCodeService";
import { QrCodeError } from "@/errors/errors";

describe("QrCodeService", () => {
  it("cria, serializa e interpreta um QR Code de check-in", () => {
    const value = QrCodeService.createTripCheckInValue({ tripId: "trip-1" });

    expect(QrCodeService.parse(value)).toEqual({
      type: "trip-check-in",
      tripId: "trip-1",
    });
  });

  it("aceita o QR Code quando o tipo e a viagem esperados coincidem", () => {
    const value = QrCodeService.createTripCheckInValue({ tripId: "trip-1" });

    expect(
      QrCodeService.parse(value, {
        expectedTripId: "trip-1",
        expectedType: "trip-check-in",
      }),
    ).toEqual({ type: "trip-check-in", tripId: "trip-1" });
  });

  it("rejeita conteúdo inválido e identificador vazio", () => {
    expect(() => QrCodeService.parse("não é json")).toThrow(QrCodeError);
    expect(() => QrCodeService.createTripCheckInPayload({ tripId: " " })).toThrow(QrCodeError);
  });

  it("rejeita versão e viagem incompatíveis", () => {
    const unsupportedVersion = JSON.stringify({
      type: "trip-check-in",
      version: 2,
      payload: { tripId: "trip-1" },
    });
    const value = QrCodeService.createTripCheckInValue({ tripId: "trip-1" });

    expect(() => QrCodeService.parse(unsupportedVersion)).toThrow("versão");
    expect(() => QrCodeService.parse(value, { expectedTripId: "trip-2" })).toThrow("outra viagem");
  });

  it("rejeita conteúdo vazio, externo, payload inválido e contexto incompatível", () => {
    expect(() => QrCodeService.parse("  ")).toThrow("vazio");
    expect(() =>
      QrCodeService.parse(JSON.stringify({ type: "external", version: 1, payload: {} })),
    ).toThrow("não pertence");
    expect(() =>
      QrCodeService.parse(JSON.stringify({ type: "trip-check-in", version: 1, payload: {} })),
    ).toThrow("identificador");
    const value = QrCodeService.createTripCheckInValue({ tripId: "trip-1" });
    expect(() => QrCodeService.parse(value, { expectedType: "other" as never })).toThrow(
      "outro fluxo",
    );
    expect(() => QrCodeService.parse(value, { expectedTripId: " " })).toThrow("inválido");
  });
});
