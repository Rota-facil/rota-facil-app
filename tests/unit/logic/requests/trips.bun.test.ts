import { describe, expect, it } from "bun:test";
import { TripRequest } from "@/http/request/tripRequest";
import { stubHttpClientMethod } from "./http-client-double";

describe("Listagem paginada das viagens do dia", () => {
  it("lista as viagens do dia com paginação, ordenação e Bearer", async () => {
    const accessToken = "token-de-teste";
    const getRequest = stubHttpClientMethod("get", () =>
      Promise.resolve({
        content: [],
        page: {
          size: 10,
          number: 1,
          totalElements: 0,
          totalPages: 0,
        },
      }),
    );

    await TripRequest.getTrips(accessToken, {
      page: 1,
      size: 10,
      sort: ["createdAt,desc", "name,asc"],
    });

    expect(getRequest.calls).toContainEqual([
      "/trips/today?page=1&size=10&sort=createdAt%2Cdesc&sort=name%2Casc",
      { headers: { Authorization: `Bearer ${accessToken}` } },
    ]);

    getRequest.restore();
  });
});

describe("Listagem das viagens do usuário no dia", () => {
  it("lista somente as viagens do usuário no dia atual", async () => {
    const accessToken = "token-de-teste";
    const getRequest = stubHttpClientMethod("get", () => Promise.resolve([]));

    await TripRequest.getMyTrips(accessToken);

    expect(getRequest.calls).toContainEqual([
      "/trips/my-today",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    ]);

    getRequest.restore();
  });

  it("propaga a falha ao carregar as viagens do usuário", async () => {
    const error = new Error("viagens indisponíveis");
    const getRequest = stubHttpClientMethod("get", () => Promise.reject(error));

    await expect(TripRequest.getMyTrips("token-de-teste")).rejects.toBe(error);

    getRequest.restore();
  });
});

describe("Início da viagem de ida com localização", () => {
  it("envia as coordenadas atuais no corpo JSON da inicialização", async () => {
    const accessToken = "token-de-teste";
    const postRequest = stubHttpClientMethod("post", () =>
      Promise.resolve({
        id: "trip-1",
      }),
    );
    const payload = { latitude: -3.7319, longitude: -38.5267 };

    await TripRequest.initTrip(accessToken, "trip-1", payload);

    expect(postRequest.calls).toContainEqual([
      "/trips/trip-1/init",
      payload,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    ]);

    postRequest.restore();
  });

  it("propaga a falha da inicialização da viagem", async () => {
    const error = new Error("viagem não pode ser iniciada");
    const postRequest = stubHttpClientMethod("post", () => Promise.reject(error));

    await expect(
      TripRequest.initTrip("token-de-teste", "trip-1", {
        latitude: -3.7319,
        longitude: -38.5267,
      }),
    ).rejects.toBe(error);

    postRequest.restore();
  });
});

describe("Início da viagem de retorno", () => {
  it("inicia o retorno sem enviar corpo", async () => {
    const accessToken = "token-de-teste";
    const postRequest = stubHttpClientMethod("post", () =>
      Promise.resolve({
        id: "trip-1",
      }),
    );

    await TripRequest.initTripReturn(accessToken, "trip-1");

    expect(postRequest.calls).toContainEqual([
      "/trips/trip-1/return",
      undefined,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    ]);

    postRequest.restore();
  });

  it("propaga a falha ao iniciar o retorno", async () => {
    const error = new Error("retorno não pode ser iniciado");
    const postRequest = stubHttpClientMethod("post", () => Promise.reject(error));

    await expect(TripRequest.initTripReturn("token-de-teste", "trip-1")).rejects.toBe(error);

    postRequest.restore();
  });
});

describe("Check-in do aluno com localização", () => {
  it("envia as coordenadas do aluno e não depende de corpo de resposta", async () => {
    const accessToken = "token-de-teste";
    const postRequest = stubHttpClientMethod("post", () => Promise.resolve(undefined));
    const payload = { latitude: -3.7319, longitude: -38.5267 };

    await TripRequest.checkInTrip(accessToken, "trip-1", payload);

    expect(postRequest.calls).toContainEqual([
      "/trips/trip-1/checkin",
      payload,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    ]);

    postRequest.restore();
  });

  it("propaga a falha do check-in", async () => {
    const error = new Error("check-in recusado");
    const postRequest = stubHttpClientMethod("post", () => Promise.reject(error));

    await expect(
      TripRequest.checkInTrip("token-de-teste", "trip-1", {
        latitude: -3.7319,
        longitude: -38.5267,
      }),
    ).rejects.toBe(error);

    postRequest.restore();
  });
});
