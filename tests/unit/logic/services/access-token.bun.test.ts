import { describe, expect, it } from "bun:test";
import { normalizeAccessToken } from "@/core/service/accessTokenService";
import { HttpClientError } from "@/errors/errors";

describe("Normalização do token de acesso", () => {
  it("remove espaços e o prefixo Bearer", () => {
    expect(normalizeAccessToken("  Bearer eyJ.token.sig  ")).toBe("eyJ.token.sig");
  });

  it("remove aspas acidentais ao redor do token", () => {
    expect(normalizeAccessToken('"eyJ.token.sig"')).toBe("eyJ.token.sig");
  });

  it("rejeita token vazio", () => {
    expect(() => normalizeAccessToken("Bearer   ")).toThrow(HttpClientError);
  });
});
