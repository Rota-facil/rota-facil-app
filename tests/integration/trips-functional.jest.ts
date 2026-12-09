import { describe, expect, it } from "@jest/globals";
import { HttpResponse, http } from "msw";
import { TripRequest } from "@/http/request/tripRequest";
import { MswServer } from "../mocks/server";

const API_URL = "https://api.example.com";
const ACCESS_TOKEN = "integration-token";

describe("Viagens funcionais — TripRequest", () => {
  it("CT-006 — retorna viagens da prefeitura entregue pelo contrato", async () => {
    MswServer.use(
      http.get(`${API_URL}/trips/today`, ({ request }) => {
        expect(request.headers.get("authorization")).toBe(`Bearer ${ACCESS_TOKEN}`);
        expect(new URL(request.url).search).toBe("?page=0&size=10&sort=shift%2Casc");
        return HttpResponse.json({
          content: [{ id: "trip-a", prefectureId: "prefecture-a" }],
          totalPages: 1,
          totalElements: 1,
          number: 0,
          size: 10,
        });
      }),
    );

    await expect(
      TripRequest.getTrips(ACCESS_TOKEN, { page: 0, size: 10, sort: ["shift,asc"] }),
    ).resolves.toEqual({
      content: [{ id: "trip-a", prefectureId: "prefecture-a" }],
      totalPages: 1,
      totalElements: 1,
      number: 0,
      size: 10,
    });
  });

  it("CT-007 — consulta os detalhes da viagem acessível", async () => {
    MswServer.use(
      http.get(`${API_URL}/trips/trip-a`, ({ request }) => {
        expect(request.headers.get("authorization")).toBe(`Bearer ${ACCESS_TOKEN}`);
        return HttpResponse.json({ id: "trip-a", route: { name: "Rota Centro" } });
      }),
    );

    await expect(TripRequest.getTrip(ACCESS_TOKEN, "trip-a")).resolves.toEqual({
      id: "trip-a",
      route: { name: "Rota Centro" },
    });
  });

  it("CT-008 — inscreve o aluno com instituição e ponto informados", async () => {
    let receivedBody: unknown;

    MswServer.use(
      http.post(`${API_URL}/trips/trip-a/join`, async ({ request }) => {
        receivedBody = await request.json();
        return HttpResponse.json({ id: "trip-user-a", presence: "PENDING" });
      }),
    );

    await expect(
      TripRequest.joinTrip(ACCESS_TOKEN, "trip-a", {
        institutionId: "institution-a",
        boardPointId: "point-a",
        going: true,
        return_: false,
      }),
    ).resolves.toEqual({ id: "trip-user-a", presence: "PENDING" });

    expect(receivedBody).toEqual({
      institutionId: "institution-a",
      boardPointId: "point-a",
      going: true,
      return_: false,
    });
  });

  it("CT-009 — cancela a participação na viagem", async () => {
    MswServer.use(
      http.post(`${API_URL}/trips/trip-a/exit`, ({ request }) => {
        expect(request.headers.get("authorization")).toBe(`Bearer ${ACCESS_TOKEN}`);
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await expect(TripRequest.exitTrip(ACCESS_TOKEN, "trip-a")).resolves.toBeUndefined();
  });

  it("CT-010 — registra o check-in na viagem ativa", async () => {
    let receivedBody: unknown;

    MswServer.use(
      http.post(`${API_URL}/trips/trip-a/checkin`, async ({ request }) => {
        receivedBody = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await expect(
      TripRequest.checkInTrip(ACCESS_TOKEN, "trip-a", { latitude: -3.73, longitude: -38.52 }),
    ).resolves.toBeUndefined();

    expect(receivedBody).toEqual({ latitude: -3.73, longitude: -38.52 });
  });

  it("CT-011 — recusa o segundo check-in com conflito", async () => {
    let checkInCount = 0;

    MswServer.use(
      http.post(`${API_URL}/trips/trip-a/checkin`, () => {
        checkInCount += 1;
        return checkInCount === 1
          ? new HttpResponse(null, { status: 204 })
          : HttpResponse.json({ message: "Check-in já registrado" }, { status: 409 });
      }),
    );

    await TripRequest.checkInTrip(ACCESS_TOKEN, "trip-a", { latitude: 1, longitude: 2 });
    await expect(
      TripRequest.checkInTrip(ACCESS_TOKEN, "trip-a", { latitude: 1, longitude: 2 }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("CT-012 — recusa check-in fora de viagem ativa com o motivo do contrato", async () => {
    MswServer.use(
      http.post(`${API_URL}/trips/inactive-trip/checkin`, () =>
        HttpResponse.json({ message: "A viagem não está ativa" }, { status: 422 }),
      ),
    );

    await expect(
      TripRequest.checkInTrip(ACCESS_TOKEN, "inactive-trip", { latitude: 1, longitude: 2 }),
    ).rejects.toMatchObject({ status: 422, message: "A viagem não está ativa" });
  });
});
