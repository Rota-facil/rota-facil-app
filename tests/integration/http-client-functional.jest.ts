import { describe, expect, it } from "@jest/globals";
import { HttpResponse, http } from "msw";
import { HttpClientError } from "@/errors/errors";
import { httpClient } from "@/http/httpClient/httpClient";
import { MswServer } from "../mocks/server";

const API_URL = "https://api.example.com";

describe("Cliente HTTP funcional", () => {
  it("serializa JSON e preserva autenticação no contrato", async () => {
    let receivedBody: unknown;

    MswServer.use(
      http.post(`${API_URL}/integration/payload`, async ({ request }) => {
        expect(request.headers.get("content-type")).toBe("application/json");
        expect(request.headers.get("authorization")).toBe("Bearer integration-token");
        receivedBody = await request.json();
        return HttpResponse.json({ accepted: true });
      }),
    );

    await expect(
      httpClient.post(
        "/integration/payload",
        { prefectureId: "prefecture-a", enabled: true },
        { headers: { Authorization: "Bearer integration-token" } },
      ),
    ).resolves.toEqual({ accepted: true });

    expect(receivedBody).toEqual({ prefectureId: "prefecture-a", enabled: true });
  });

  it("mantém multipart sem sobrescrever o Content-Type do runtime", async () => {
    MswServer.use(
      http.post(`${API_URL}/integration/upload`, ({ request }) => {
        expect(request.headers.get("content-type")).toContain("multipart/form-data");
        return HttpResponse.json({ uploaded: true });
      }),
    );

    const formData = new FormData();
    formData.append("file", "fixture-content");

    await expect(httpClient.postFormData("/integration/upload", formData)).resolves.toEqual({
      uploaded: true,
    });
  });

  it("converte respostas 401 autenticadas em expiração de sessão", async () => {
    MswServer.use(
      http.get(`${API_URL}/integration/protected`, () =>
        HttpResponse.json({ message: "Sessão expirada" }, { status: 401 }),
      ),
    );

    await expect(
      httpClient.get("/integration/protected", {
        headers: { Authorization: "Bearer integration-token" },
      }),
    ).rejects.toMatchObject({ status: 401, shouldExpireSession: true });
  });

  it("preserva status e mensagem de uma falha 5xx", async () => {
    MswServer.use(
      http.get(`${API_URL}/integration/server-error`, () =>
        HttpResponse.json({ message: "Serviço indisponível" }, { status: 503 }),
      ),
    );

    await expect(httpClient.get("/integration/server-error")).rejects.toMatchObject({
      status: 503,
      message: "Serviço indisponível",
    });
  });

  it("distingue payload inválido e falha de rede", async () => {
    MswServer.use(
      http.get(
        `${API_URL}/integration/malformed`,
        () => new HttpResponse("not-json", { status: 200 }),
      ),
      http.get(`${API_URL}/integration/network`, () => HttpResponse.error()),
    );

    await expect(httpClient.get("/integration/malformed")).rejects.toBeInstanceOf(HttpClientError);
    await expect(httpClient.get("/integration/network")).rejects.toBeInstanceOf(HttpClientError);
  });
});
