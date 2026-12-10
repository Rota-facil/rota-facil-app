import { describe, expect, it } from "@jest/globals";
import { HttpResponse, http } from "msw";
import { PrefectureRequest } from "@/http/request/prefectureRequest";
import { UserRequest } from "@/http/request/userRequest";
import { MswServer } from "../mocks/server";

const API_URL = "https://api.example.com";
const ACCESS_TOKEN = "integration-token";

describe("Conta e prefeitura funcionais", () => {
  it("CT-002 — atualiza os dados editáveis do usuário autenticado", async () => {
    let receivedBody: unknown;

    MswServer.use(
      http.put(`${API_URL}/users/update`, async ({ request }) => {
        expect(request.headers.get("authorization")).toBe(`Bearer ${ACCESS_TOKEN}`);
        receivedBody = await request.json();

        return HttpResponse.json({
          id: "user-a",
          name: "Nome atualizado",
          email: "updated@example.com",
          cpf: "12345678901",
          prefecture: { id: "prefecture-a", name: "Prefeitura A", region: "Norte" },
          active: true,
          completedTrips: 3,
          trips: 4,
          score: 5,
          status: "AVAILABLE",
          role: "STUDENT",
          createdAt: "2026-12-09T00:00:00Z",
        });
      }),
    );

    await expect(
      UserRequest.update(ACCESS_TOKEN, {
        prefectureId: "prefecture-a",
        name: "Nome atualizado",
        email: "updated@example.com",
        cpf: "12345678901",
      }),
    ).resolves.toMatchObject({ id: "user-a", name: "Nome atualizado" });

    expect(receivedBody).toEqual({
      prefectureId: "prefecture-a",
      name: "Nome atualizado",
      email: "updated@example.com",
      cpf: "12345678901",
    });
  });

  it("CT-003 — desativa a conta somente pela operação autenticada", async () => {
    MswServer.use(
      http.delete(`${API_URL}/auth/deactivate`, ({ request }) => {
        expect(request.headers.get("authorization")).toBe(`Bearer ${ACCESS_TOKEN}`);
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await expect(UserRequest.deleteAccount(ACCESS_TOKEN)).resolves.toBeUndefined();
  });

  it("CT-005 — registra avaliação associada ao destinatário e à nota", async () => {
    let receivedBody: unknown;

    MswServer.use(
      http.post(`${API_URL}/feedbacks`, async ({ request }) => {
        receivedBody = await request.json();
        return HttpResponse.json({
          senderEmail: "student@example.com",
          receiverEmail: "driver@example.com",
          note: 5,
          feedback: "Viagem segura",
          createdAt: "2026-12-09T00:00:00Z",
        });
      }),
    );

    await expect(
      UserRequest.evaluateUser(ACCESS_TOKEN, {
        receiverId: "driver-a",
        note: 5,
        feedback: "Viagem segura",
      }),
    ).resolves.toMatchObject({ receiverEmail: "driver@example.com", note: 5 });

    expect(receivedBody).toEqual({
      receiverId: "driver-a",
      note: 5,
      feedback: "Viagem segura",
    });
  });

  it("CT-014 — solicita mudança de prefeitura para o destino selecionado", async () => {
    MswServer.use(
      http.patch(`${API_URL}/users/prefecture-b/change`, ({ request }) => {
        expect(request.headers.get("authorization")).toBe(`Bearer ${ACCESS_TOKEN}`);
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await expect(
      PrefectureRequest.changeUserPrefecture(ACCESS_TOKEN, "prefecture-b"),
    ).resolves.toBeUndefined();
  });
});
