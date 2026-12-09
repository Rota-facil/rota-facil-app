import { describe, expect, it } from "@jest/globals";
import { HttpResponse, http } from "msw";
import { BusRequest } from "@/http/request/busRequest";
import { MswServer } from "../mocks/server";

const API_URL = "https://api.example.com";
const ACCESS_TOKEN = "integration-token";

describe("Veículo funcional — BusRequest", () => {
  it("consulta o veículo do motorista autenticado", async () => {
    MswServer.use(
      http.get(`${API_URL}/vehicles/drivers/driver-a`, ({ request }) => {
        expect(request.headers.get("authorization")).toBe(`Bearer ${ACCESS_TOKEN}`);
        return HttpResponse.json({
          id: "bus-a",
          prefectureId: "prefecture-a",
          capacity: 30,
          plate: "ABC1D23",
          createdAt: "2026-12-09T00:00:00Z",
          driver: { id: "driver-a", name: "Motorista A", email: "driver@example.com" },
          status: "AVAILABLE",
        });
      }),
    );

    await expect(BusRequest.getBusByDriver(ACCESS_TOKEN, "driver-a")).resolves.toMatchObject({
      id: "bus-a",
      plate: "ABC1D23",
      driver: { id: "driver-a" },
    });
  });
});
