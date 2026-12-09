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
});
