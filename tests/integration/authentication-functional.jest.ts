import { describe, expect, it } from "@jest/globals";
import { HttpResponse, http } from "msw";
import { AuthRequest } from "@/http/request/authRequest";
import { MswServer } from "../mocks/server";

const API_URL = "https://api.example.com";

describe("Cadastro funcional — AuthRequest", () => {
  it("CT-001/CT-004 — cadastra usuário com a prefeitura selecionada", async () => {
    let receivedBody: unknown;

    MswServer.use(
      http.post(`${API_URL}/auth/register`, async ({ request }) => {
        receivedBody = await request.json();
        return HttpResponse.json({ accessToken: "Bearer created-user-token" }, { status: 201 });
      }),
    );

    await expect(
      AuthRequest.register({
        name: "Aluno de integração",
        email: "aluno.integration@example.com",
        password: "senha-segura",
        cpf: "12345678901",
        prefectureId: "prefecture-a",
      }),
    ).resolves.toEqual({ accessToken: "Bearer created-user-token" });

    expect(receivedBody).toEqual({
      name: "Aluno de integração",
      email: "aluno.integration@example.com",
      password: "senha-segura",
      cpf: "12345678901",
      prefectureId: "prefecture-a",
    });
  });

  it("HU002 — autentica o usuário com credenciais válidas", async () => {
    let receivedBody: unknown;

    MswServer.use(
      http.post(`${API_URL}/auth/login`, async ({ request }) => {
        receivedBody = await request.json();
        return HttpResponse.json({ accessToken: "Bearer login-token" });
      }),
    );

    await expect(
      AuthRequest.login({ email: "aluno@example.com", password: "senha-segura" }),
    ).resolves.toEqual({ accessToken: "Bearer login-token" });

    expect(receivedBody).toEqual({ email: "aluno@example.com", password: "senha-segura" });
  });

  it("HU002 — encerra a sessão autenticada sem corpo", async () => {
    MswServer.use(
      http.delete(`${API_URL}/auth/logout`, ({ request }) => {
        expect(request.headers.get("authorization")).toBe("Bearer login-token");
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await expect(AuthRequest.logout("login-token")).resolves.toBeUndefined();
  });

  it("HU002 — conclui cadastro Google com pendingToken codificado", async () => {
    let receivedBody: unknown;

    MswServer.use(
      http.post(`${API_URL}/auth/complete/google`, async ({ request }) => {
        const url = new URL(request.url);
        expect(url.searchParams.get("pendingToken")).toBe("pending token/1");
        receivedBody = await request.json();
        return HttpResponse.json({ accessToken: "Bearer google-token" });
      }),
    );

    await expect(
      AuthRequest.completeGoogleRegistration("pending token/1", {
        cpf: "12345678901",
        prefectureId: "prefecture-a",
      }),
    ).resolves.toEqual({ accessToken: "Bearer google-token" });

    expect(receivedBody).toEqual({ cpf: "12345678901", prefectureId: "prefecture-a" });
  });
});
