import { describe, expect, it } from "@jest/globals";
import { HttpResponse, http } from "msw";
import { TripRequest } from "@/http/request/tripRequest";
import { MswServer } from "../mocks/server";

const API_URL = "https://api.example.com";
const ACCESS_TOKEN = "driver-integration-token";

describe("Viagens do motorista funcionais — TripRequest", () => {
  it("CT-015 — lista as viagens atribuídas ao motorista no dia", async () => {
    MswServer.use(
      http.get(`${API_URL}/trips/my-today`, ({ request }) => {
        expect(request.headers.get("authorization")).toBe(`Bearer ${ACCESS_TOKEN}`);
        return HttpResponse.json([{ id: "trip-driver-a", progress: "NOT_STARTED" }]);
      }),
    );

    await expect(TripRequest.getMyTrips(ACCESS_TOKEN)).resolves.toEqual([
      { id: "trip-driver-a", progress: "NOT_STARTED" },
    ]);
  });

  it("CT-017 — finaliza o retorno da viagem em andamento", async () => {
    MswServer.use(
      http.post(`${API_URL}/trips/trip-driver-a/return`, ({ request }) => {
        expect(request.headers.get("authorization")).toBe(`Bearer ${ACCESS_TOKEN}`);
        return HttpResponse.json({ id: "trip-driver-a", progress: "RETURN_FINISHED" });
      }),
    );

    await expect(TripRequest.initTripReturn(ACCESS_TOKEN, "trip-driver-a")).resolves.toEqual({
      id: "trip-driver-a",
      progress: "RETURN_FINISHED",
    });
  });

  it("CT-018 — cancela a viagem com justificativa não vazia", async () => {
    let receivedBody: unknown;

    MswServer.use(
      http.post(`${API_URL}/trips/trip-driver-a/cancel`, async ({ request }) => {
        receivedBody = await request.json();
        return HttpResponse.json({ id: "trip-driver-a", progress: "CANCELLED" });
      }),
    );

    await expect(
      TripRequest.cancelTrip(ACCESS_TOKEN, "trip-driver-a", {
        reasonOfCancellation: "Falha mecânica",
      }),
    ).resolves.toEqual({ id: "trip-driver-a", progress: "CANCELLED" });

    expect(receivedBody).toEqual({ reasonOfCancellation: "Falha mecânica" });
  });

  it("CT-020 — consulta os alunos vinculados à viagem", async () => {
    MswServer.use(
      http.get(`${API_URL}/trips/trip-driver-a/students`, () =>
        HttpResponse.json([
          {
            id: "trip-user-a",
            student: { id: "student-a", name: "Aluno A", email: "student@example.com" },
            institutionName: "Escola A",
            boardPointName: "Ponto A",
            presence: "PENDING",
            score: 0,
            going: true,
            return_: false,
          },
        ]),
      ),
    );

    await expect(TripRequest.getTripStudents(ACCESS_TOKEN, "trip-driver-a")).resolves.toMatchObject(
      [{ id: "trip-user-a", student: { id: "student-a" } }],
    );
  });

  it("CT-021 — processa a posição atual na rota do motorista", async () => {
    MswServer.use(
      http.post(`${API_URL}/trips/trip-driver-a/process`, ({ request }) => {
        expect(request.headers.get("authorization")).toBe(`Bearer ${ACCESS_TOKEN}`);
        expect(new URL(request.url).search).toBe("?latitude=-3.73&longitude=-38.52");
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await expect(
      TripRequest.processTripPosition(ACCESS_TOKEN, {
        tripId: "trip-driver-a",
        latitude: -3.73,
        longitude: -38.52,
      }),
    ).resolves.toBeUndefined();
  });
});
