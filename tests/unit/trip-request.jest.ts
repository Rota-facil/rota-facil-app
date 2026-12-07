import { describe, expect, it } from "@jest/globals";
import { httpClient } from "@/http/httpClient/httpClient";
import { TripRequest } from "@/http/request/tripRequest";

describe("TripRequest.getTrips", () => {
  it("lista as viagens do dia com paginação, ordenação e Bearer", async () => {
    const accessToken = "token-de-teste";
    const getRequest = jest.spyOn(httpClient, "get").mockResolvedValue({
      content: [],
      page: {
        size: 10,
        number: 1,
        totalElements: 0,
        totalPages: 0,
      },
    });

    await TripRequest.getTrips(accessToken, {
      page: 1,
      size: 10,
      sort: ["createdAt,desc", "name,asc"],
    });

    expect(getRequest).toHaveBeenCalledWith(
      "/trips/today?page=1&size=10&sort=createdAt%2Cdesc&sort=name%2Casc",
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );

    getRequest.mockRestore();
  });
});

describe("TripRequest.getMyTrips", () => {
  it("lista somente as viagens do usuário no dia atual", async () => {
    const accessToken = "token-de-teste";
    const getRequest = jest.spyOn(httpClient, "get").mockResolvedValue([]);

    await TripRequest.getMyTrips(accessToken);

    expect(getRequest).toHaveBeenCalledWith("/trips/my-today", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    getRequest.mockRestore();
  });

  it("propaga a falha ao carregar as viagens do usuário", async () => {
    const error = new Error("viagens indisponíveis");
    const getRequest = jest.spyOn(httpClient, "get").mockRejectedValue(error);

    await expect(TripRequest.getMyTrips("token-de-teste")).rejects.toBe(error);

    getRequest.mockRestore();
  });
});

describe("TripRequest.initTrip", () => {
  it("envia as coordenadas atuais no corpo JSON da inicialização", async () => {
    const accessToken = "token-de-teste";
    const postRequest = jest.spyOn(httpClient, "post").mockResolvedValue({
      id: "trip-1",
    });
    const payload = { latitude: -3.7319, longitude: -38.5267 };

    await TripRequest.initTrip(accessToken, "trip-1", payload);

    expect(postRequest).toHaveBeenCalledWith("/trips/trip-1/init", payload, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    postRequest.mockRestore();
  });

  it("propaga a falha da inicialização da viagem", async () => {
    const error = new Error("viagem não pode ser iniciada");
    const postRequest = jest.spyOn(httpClient, "post").mockRejectedValue(error);

    await expect(
      TripRequest.initTrip("token-de-teste", "trip-1", {
        latitude: -3.7319,
        longitude: -38.5267,
      }),
    ).rejects.toBe(error);

    postRequest.mockRestore();
  });
});

describe("TripRequest.initTripReturn", () => {
  it("inicia o retorno sem enviar corpo", async () => {
    const accessToken = "token-de-teste";
    const postRequest = jest.spyOn(httpClient, "post").mockResolvedValue({
      id: "trip-1",
    });

    await TripRequest.initTripReturn(accessToken, "trip-1");

    expect(postRequest).toHaveBeenCalledWith("/trips/trip-1/return", undefined, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    postRequest.mockRestore();
  });

  it("propaga a falha ao iniciar o retorno", async () => {
    const error = new Error("retorno não pode ser iniciado");
    const postRequest = jest.spyOn(httpClient, "post").mockRejectedValue(error);

    await expect(TripRequest.initTripReturn("token-de-teste", "trip-1")).rejects.toBe(error);

    postRequest.mockRestore();
  });
});

describe("TripRequest.checkInTrip", () => {
  it("envia as coordenadas do aluno e não depende de corpo de resposta", async () => {
    const accessToken = "token-de-teste";
    const postRequest = jest.spyOn(httpClient, "post").mockResolvedValue(undefined);
    const payload = { latitude: -3.7319, longitude: -38.5267 };

    await TripRequest.checkInTrip(accessToken, "trip-1", payload);

    expect(postRequest).toHaveBeenCalledWith("/trips/trip-1/checkin", payload, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    postRequest.mockRestore();
  });

  it("propaga a falha do check-in", async () => {
    const error = new Error("check-in recusado");
    const postRequest = jest.spyOn(httpClient, "post").mockRejectedValue(error);

    await expect(
      TripRequest.checkInTrip("token-de-teste", "trip-1", {
        latitude: -3.7319,
        longitude: -38.5267,
      }),
    ).rejects.toBe(error);

    postRequest.mockRestore();
  });
});
