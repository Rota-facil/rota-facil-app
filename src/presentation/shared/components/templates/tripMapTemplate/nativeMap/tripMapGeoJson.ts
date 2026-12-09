import type { TripMapCoordinate } from "@/hooks/tripMapModel";

interface TripMapLineFeatureCollection {
  readonly type: "FeatureCollection";
  readonly features: [
    {
      type: "Feature";
      properties: null;
      geometry: {
        type: "LineString";
        coordinates: [number, number][];
      };
    },
  ];
}

function buildTripRouteGeoJson(
  coordinates: TripMapCoordinate[],
): TripMapLineFeatureCollection | null {
  if (coordinates.length < 2) {
    return null;
  }

  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: null,
        geometry: {
          type: "LineString",
          coordinates: coordinates.map(({ latitude, longitude }): [number, number] => [
            longitude,
            latitude,
          ]),
        },
      },
    ],
  };
}

export type { TripMapLineFeatureCollection };
export { buildTripRouteGeoJson };
