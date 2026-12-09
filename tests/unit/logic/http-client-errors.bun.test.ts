import { describe, expect, it } from "bun:test";
import { HttpClientError, type HttpServerError } from "@/errors/errors";
import { extractErrorMessage } from "@/http/httpClient/extractErrorMessage";
import { request } from "@/http/httpClient/httpClient";

describe("Extração de mensagens HTTP", () => {
  it("prioriza mensagem aninhada em erros de validação", () => {
    expect(
      extractErrorMessage({
        fieldErrors: { email: ["E-mail inválido"] },
        message: null,
      }),
    ).toBe("E-mail inválido");
    expect(extractErrorMessage({ errors: [{ defaultMessage: "CPF inválido" }] })).toBe(
      "CPF inválido",
    );
  });

  it("retorna nulo para payloads sem mensagem utilizável", () => {
    expect(extractErrorMessage(null)).toBeNull();
    expect(extractErrorMessage({ errors: [{ code: 422 }] })).toBeNull();
    expect(extractErrorMessage({ message: "" })).toBeNull();
  });
});

describe("Falhas do cliente HTTP", () => {
  it("converte falha de rede em erro de cliente", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      throw new Error("network failure");
    };

    try {
      await expect(request("/trips")).rejects.toBeInstanceOf(HttpClientError);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("marca 401 autenticado como expiração de sessão", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: "Sessão expirada" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });

    try {
      await expect(
        request("/users/me", { headers: { Authorization: "Bearer" } }),
      ).rejects.toMatchObject({
        message: "Sessão expirada",
        shouldExpireSession: true,
        status: 401,
      } satisfies Partial<HttpServerError>);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("aceita resposta sem corpo e rejeita JSON inválido", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (input) => {
      const path = String(input);

      if (path.endsWith("/empty")) {
        return new Response(null, { status: 204 });
      }

      return new Response("not-json", { status: 200 });
    };

    try {
      await expect(request("/empty")).resolves.toBeUndefined();
      await expect(request("/malformed")).rejects.toMatchObject({
        message: "Falha ao processar resposta do servidor",
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
