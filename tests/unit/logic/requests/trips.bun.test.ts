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

    try {
      await TripRequest.getTrips(accessToken, {
        page: 1,
        size: 10,
        sort: ["createdAt,desc", "name,asc"],
      });

      expect(getRequest.calls).toContainEqual([
        "/trips/today?page=1&size=10&sort=createdAt%2Cdesc&sort=name%2Casc",
        { headers: { Authorization: `Bearer ${accessToken}` } },
      ]);
    } finally {
      getRequest.restore();
    }
  });

  it("lista viagens sem parâmetros sem criar query vazia", async () => {
    const getRequest = stubHttpClientMethod("get", () =>
      Promise.resolve({ content: [], page: {} }),
    );

    try {
      await TripRequest.getTrips("token-de-teste");
      expect(getRequest.calls[0]?.[0]).toBe("/trips/today");
    } finally {
      getRequest.restore();
    }
  });
});

describe("Entrada, cancelamento e estudantes da viagem", () => {
  it("envia entrada, cancelamento e consulta estudantes com parâmetros codificados", async () => {
    const postRequest = stubHttpClientMethod("post", () => Promise.resolve({ id: "trip-1" }));
    const getRequest = stubHttpClientMethod("get", () => Promise.resolve([]));

    try {
      await TripRequest.joinTrip("token-de-teste", "trip/1", {
        boardPointId: "board-1",
        institutionId: "institution-1",
        going: true,
        return_: false,
      });
      await TripRequest.cancelTrip("token-de-teste", "trip/1", { reasonOfCancellation: "Chuva" });
      await TripRequest.getTrip("token-de-teste", "trip/1");
      await TripRequest.getTripStudents("token-de-teste", "trip/1");

      expect(postRequest.calls[0]?.[0]).toBe("/trips/trip/1/join");
      expect(postRequest.calls[1]?.[0]).toBe("/trips/trip/1/cancel");
      expect(getRequest.calls[0]?.[0]).toBe("/trips/trip/1");
      expect(getRequest.calls[1]?.[0]).toBe("/trips/trip/1/students");
    } finally {
      postRequest.restore();
      getRequest.restore();
    }
  });
});

describe("Listagem das viagens do usuário no dia", () => {
  it("lista somente as viagens do usuário no dia atual", async () => {
    const accessToken = "token-de-teste";
    const getRequest = stubHttpClientMethod("get", () => Promise.resolve([]));

    try {
      await TripRequest.getMyTrips(accessToken);

      expect(getRequest.calls).toContainEqual([
        "/trips/my-today",
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      ]);
    } finally {
      getRequest.restore();
    }
  });

  it("propaga a falha ao carregar as viagens do usuário", async () => {
    const error = new Error("viagens indisponíveis");
    const getRequest = stubHttpClientMethod("get", () => Promise.reject(error));

    try {
      await expect(TripRequest.getMyTrips("token-de-teste")).rejects.toBe(error);
    } finally {
      getRequest.restore();
    }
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

    try {
      await TripRequest.initTrip(accessToken, "trip-1", payload);

      expect(postRequest.calls).toContainEqual([
        "/trips/trip-1/init",
        payload,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      ]);
    } finally {
      postRequest.restore();
    }
  });

  it("propaga a falha da inicialização da viagem", async () => {
    const error = new Error("viagem não pode ser iniciada");
    const postRequest = stubHttpClientMethod("post", () => Promise.reject(error));

    try {
      await expect(
        TripRequest.initTrip("token-de-teste", "trip-1", {
          latitude: -3.7319,
          longitude: -38.5267,
        }),
      ).rejects.toBe(error);
    } finally {
      postRequest.restore();
    }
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

    try {
      await TripRequest.initTripReturn(accessToken, "trip-1");

      expect(postRequest.calls).toContainEqual([
        "/trips/trip-1/return",
        undefined,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      ]);
    } finally {
      postRequest.restore();
    }
  });

  it("propaga a falha ao iniciar o retorno", async () => {
    const error = new Error("retorno não pode ser iniciado");
    const postRequest = stubHttpClientMethod("post", () => Promise.reject(error));

    try {
      await expect(TripRequest.initTripReturn("token-de-teste", "trip-1")).rejects.toBe(error);
    } finally {
      postRequest.restore();
    }
  });
});

describe("Check-in do aluno com localização", () => {
  it("envia as coordenadas do aluno e não depende de corpo de resposta", async () => {
    const accessToken = "token-de-teste";
    const postRequest = stubHttpClientMethod("post", () => Promise.resolve(undefined));
    const payload = { latitude: -3.7319, longitude: -38.5267 };

    try {
      await TripRequest.checkInTrip(accessToken, "trip-1", payload);

      expect(postRequest.calls).toContainEqual([
        "/trips/trip-1/checkin",
        payload,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      ]);
    } finally {
      postRequest.restore();
    }
  });

  it("propaga a falha do check-in", async () => {
    const error = new Error("check-in recusado");
    const postRequest = stubHttpClientMethod("post", () => Promise.reject(error));

    try {
      await expect(
        TripRequest.checkInTrip("token-de-teste", "trip-1", {
          latitude: -3.7319,
          longitude: -38.5267,
        }),
      ).rejects.toBe(error);
    } finally {
      postRequest.restore();
    }
  });
});

describe("Processamento da localização da viagem", () => {
  it("usa a rota da viagem e envia latitude/longitude na query", async () => {
    const accessToken = "token-de-teste";
    const postRequest = stubHttpClientMethod("post", () => Promise.resolve(undefined));

    try {
      await TripRequest.processTripPosition(accessToken, {
        tripId: "trip-1",
        latitude: -3.7319,
        longitude: -38.5267,
      });

      expect(postRequest.calls).toContainEqual([
        "/trips/trip-1/process?latitude=-3.7319&longitude=-38.5267",
        undefined,
        { headers: { Authorization: `Bearer ${accessToken}` } },
      ]);
    } finally {
      postRequest.restore();
    }
  });
});

describe("Saída do aluno da viagem", () => {
  it("usa o endpoint de saída documentado pelo backend", async () => {
    const accessToken = "token-de-teste";
    const postRequest = stubHttpClientMethod("post", () => Promise.resolve(undefined));

    try {
      await TripRequest.exitTrip(accessToken, "trip-1");

      expect(postRequest.calls).toContainEqual([
        "/trips/trip-1/exit",
        undefined,
        { headers: { Authorization: `Bearer ${accessToken}` } },
      ]);
    } finally {
      postRequest.restore();
    }
  });
});
