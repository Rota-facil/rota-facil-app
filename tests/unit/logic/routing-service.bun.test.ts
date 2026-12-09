import { describe, expect, it } from "bun:test";
import { RoutingService } from "@/core/service/routingService";

describe("RoutingService", () => {
  it("converte a geometria retornada pelo OSRM para coordenadas da aplicação", async () => {
    const originalFetch = globalThis.fetch;
    const fetchCalls: string[] = [];

    globalThis.fetch = async (input) => {
      fetchCalls.push(String(input));

      return new Response(
        JSON.stringify({
          code: "Ok",
          routes: [
            {
              distance: 512.4,
              duration: 94.2,
              geometry: {
                type: "LineString",
                coordinates: [
                  [-38.5267, -3.7319],
                  [-38.5281, -3.7332],
                  [-38.5312, -3.7354],
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    try {
      const result = await RoutingService.calculateRoute([
        { latitude: -3.7319, longitude: -38.5267 },
        { latitude: -3.7354, longitude: -38.5312 },
      ]);

      expect(fetchCalls).toHaveLength(1);
      expect(fetchCalls[0]).toContain(
        "/route/v1/driving/-38.5267,-3.7319;-38.5312,-3.7354?overview=full&geometries=geojson",
      );
      expect(result).toEqual({
        coordinates: [
          { latitude: -3.7319, longitude: -38.5267 },
          { latitude: -3.7332, longitude: -38.5281 },
          { latitude: -3.7354, longitude: -38.5312 },
        ],
        distanceInMeters: 512.4,
        durationInSeconds: 94.2,
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("não chama o OSRM quando há menos de dois pontos ou coordenada inválida", async () => {
    const originalFetch = globalThis.fetch;
    let fetchCalls = 0;
    globalThis.fetch = async () => {
      fetchCalls += 1;
      return new Response();
    };

    try {
      expect(await RoutingService.calculateRoute([])).toBeNull();
      expect(
        await RoutingService.calculateRoute([{ latitude: -3.73, longitude: -38.52 }]),
      ).toBeNull();
      expect(
        await RoutingService.calculateRoute([
          { latitude: 91, longitude: -38.52 },
          { latitude: -3.73, longitude: -38.52 },
        ]),
      ).toBeNull();
      expect(fetchCalls).toBe(0);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("retorna nulo quando o OSRM não encontra rota ou geometria válida", async () => {
    const originalFetch = globalThis.fetch;
    const responses = [
      { code: "NoRoute", routes: [] },
      {
        code: "Ok",
        routes: [{ distance: 10, duration: 5, geometry: { type: "LineString", coordinates: [] } }],
      },
    ];
    globalThis.fetch = async () => new Response(JSON.stringify(responses.shift()), { status: 200 });

    try {
      const points = [
        { latitude: -3.73, longitude: -38.52 },
        { latitude: -3.74, longitude: -38.53 },
      ];

      expect(await RoutingService.calculateRoute(points)).toBeNull();
      expect(await RoutingService.calculateRoute(points)).toBeNull();
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("converte falha de conexão em erro técnico da aplicação", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      throw new Error("network failure");
    };

    try {
      await expect(
        RoutingService.calculateRoute([
          { latitude: -3.73, longitude: -38.52 },
          { latitude: -3.74, longitude: -38.53 },
        ]),
      ).rejects.toThrow("Falha ao conectar com o serviço de roteamento.");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
