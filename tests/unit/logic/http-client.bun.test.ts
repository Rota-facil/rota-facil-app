import { describe, expect, it } from "bun:test";
import { httpClient } from "@/http/httpClient/httpClient";

describe("Cliente HTTP", () => {
  it("mantém o corpo FormData e deixa o runtime definir o Content-Type", async () => {
    const originalFetch = globalThis.fetch;
    const formData = new FormData();
    formData.append("file", new Blob(["conteudo"], { type: "application/pdf" }), "documento.pdf");
    let receivedInit: RequestInit | undefined;

    globalThis.fetch = async (_input, init) => {
      receivedInit = init;

      return new Response(JSON.stringify({ uploaded: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    try {
      await expect(httpClient.postFormData("/documents/cnh", formData)).resolves.toEqual({
        uploaded: true,
      });

      expect(receivedInit?.body).toBe(formData);
      expect(new Headers(receivedInit?.headers).has("Content-Type")).toBe(false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("mantém o Content-Type e a serialização dos corpos JSON", async () => {
    const originalFetch = globalThis.fetch;
    let receivedInit: RequestInit | undefined;

    globalThis.fetch = async (_input, init) => {
      receivedInit = init;

      return new Response(JSON.stringify({ saved: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    try {
      await expect(httpClient.post("/users", { name: "Aluno" })).resolves.toEqual({
        saved: true,
      });

      expect(new Headers(receivedInit?.headers).get("Content-Type")).toBe("application/json");
      expect(receivedInit?.body).toBe(JSON.stringify({ name: "Aluno" }));
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
