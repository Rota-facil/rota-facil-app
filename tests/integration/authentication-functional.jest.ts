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
});
