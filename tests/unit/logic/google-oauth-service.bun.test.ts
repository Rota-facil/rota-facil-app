import { describe, expect, it } from "bun:test";
import {
  buildGoogleOAuthCallbackUrl,
  normalizeGoogleOAuthRedirectPath,
  parseGoogleOAuthCallback,
} from "@/core/service/googleOAuthService";

describe("Callback do login Google", () => {
  it("constrói a URL do callback autenticado sem expor token em outro parâmetro", () => {
    expect(buildGoogleOAuthCallbackUrl("access token/1")).toBe(
      "rotafacil://auth/oauth2/callback?token=access+token%2F1",
    );
  });

  it("trata o deep link base com token como login autenticado", () => {
    expect(parseGoogleOAuthCallback("rotafacil://auth?token=access-token")).toEqual({
      type: "authenticated",
      accessToken: "access-token",
    });
  });

  it("trata o callback OAuth explícito como login autenticado", () => {
    expect(
      parseGoogleOAuthCallback("rotafacil://auth/oauth2/callback/?token=access-token"),
    ).toEqual({
      type: "authenticated",
      accessToken: "access-token",
    });
  });

  it("normaliza o deep link com host auth para a rota do Expo Router", () => {
    expect(
      normalizeGoogleOAuthRedirectPath("rotafacil://auth/oauth2/callback?token=access-token"),
    ).toBe("/oauth2/callback?token=access-token");
    expect(normalizeGoogleOAuthRedirectPath("/auth/oauth2/callback?token=access-token")).toBe(
      "/oauth2/callback?token=access-token",
    );
    expect(
      normalizeGoogleOAuthRedirectPath("rotafacil://auth/complete-login?token=pending-token"),
    ).toBe("/complete-login?token=pending-token");
  });

  it("preserva o fluxo de conclusão de cadastro Google", () => {
    expect(parseGoogleOAuthCallback("rotafacil://auth/complete-login?token=pending-token")).toEqual(
      {
        type: "registrationRequired",
        pendingToken: "pending-token",
      },
    );
  });

  it("rejeita protocolo, host, token ou caminho inválidos", () => {
    expect(() => parseGoogleOAuthCallback("https://auth?token=access-token")).toThrow(
      "protocolo inválido",
    );
    expect(() => parseGoogleOAuthCallback("rotafacil://other?token=access-token")).toThrow(
      "origem inválida",
    );
    expect(() => parseGoogleOAuthCallback("rotafacil://auth")).toThrow("não informou o token");
    expect(() => parseGoogleOAuthCallback("rotafacil://auth/unknown?token=access-token")).toThrow(
      "caminho inválido",
    );
  });
});
