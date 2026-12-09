import { describe, expect, it } from "bun:test";
import { buildTripRouteGeoJson } from "@/presentation/shared/components/templates/tripMapTemplate/nativeMap/tripMapGeoJson";

describe("Conversão da rota do mapa para GeoJSON", () => {
  it("converte latitude/longitude para longitude/latitude", () => {
    const result = buildTripRouteGeoJson([
      { latitude: -3.7319, longitude: -38.5267 },
      { latitude: -3.7325, longitude: -38.5274 },
    ]);

    expect(result).toEqual({
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: null,
          geometry: {
            type: "LineString",
            coordinates: [
              [-38.5267, -3.7319],
              [-38.5274, -3.7325],
            ],
          },
        },
      ],
    });
  });

  it("retorna nulo quando não há pontos suficientes para uma linha", () => {
    expect(buildTripRouteGeoJson([])).toBeNull();
    expect(buildTripRouteGeoJson([{ latitude: -3.7319, longitude: -38.5267 }])).toBeNull();
  });
});
