import { describe, expect, it } from "@jest/globals";
import { HttpResponse, http } from "msw";
import { PlaceRequest } from "@/http/request/placeRequest";
import { MswServer } from "../mocks/server";

const API_URL = "https://api.example.com";
const ACCESS_TOKEN = "integration-token";

describe("Locais funcionais — PlaceRequest", () => {
  it("CT-013 — lista instituições com paginação para a rota", async () => {
    MswServer.use(
      http.get(`${API_URL}/places/institutions`, ({ request }) => {
        expect(request.headers.get("authorization")).toBe(`Bearer ${ACCESS_TOKEN}`);
        expect(new URL(request.url).search).toBe("?page=0&size=10");
        return HttpResponse.json({
          content: [{ id: "institution-a", name: "Escola A", latitude: -3.7, longitude: -38.5 }],
          page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
        });
      }),
    );

    await expect(
      PlaceRequest.getInstitutions(ACCESS_TOKEN, { page: 0, size: 10 }),
    ).resolves.toMatchObject({ content: [{ id: "institution-a" }], page: { totalElements: 1 } });
  });

  it("lista pontos de embarque com contrato paginado", async () => {
    MswServer.use(
      http.get(`${API_URL}/places/board-points`, () =>
        HttpResponse.json({
          content: [{ id: "point-a", name: "Ponto A", latitude: -3.7, longitude: -38.5 }],
          page: { size: 20, number: 0, totalElements: 1, totalPages: 1 },
        }),
      ),
    );

    await expect(PlaceRequest.getBoardPoints(ACCESS_TOKEN)).resolves.toMatchObject({
      content: [{ id: "point-a", name: "Ponto A" }],
    });
  });
});
