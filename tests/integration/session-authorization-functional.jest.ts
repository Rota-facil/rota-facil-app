import { describe, expect, it } from "@jest/globals";
import { HttpResponse, http } from "msw";
import { TripRequest } from "@/http/request/tripRequest";
import { MswServer } from "../mocks/server";

const API_URL = "https://api.example.com";
const ACCESS_TOKEN = "integration-token";

describe("Autorização funcional — operações protegidas", () => {
  it("CT-030 — impede operação incompatível com o perfil autorizado", async () => {
    MswServer.use(
      http.post(`${API_URL}/trips/trip-a/init`, () =>
        HttpResponse.json({ message: "Perfil sem permissão" }, { status: 403 }),
      ),
    );

    await expect(
      TripRequest.initTrip(ACCESS_TOKEN, "trip-a", { latitude: 1, longitude: 2 }),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("CT-031 — rejeita acesso protegido sem autenticação", async () => {
    MswServer.use(
      http.get(`${API_URL}/trips/today`, () =>
        HttpResponse.json({ message: "Sessão expirada" }, { status: 401 }),
      ),
    );

    await expect(TripRequest.getTrips("", { page: 0 })).rejects.toMatchObject({
      status: 401,
      shouldExpireSession: true,
    });
  });
});
