import { describe, expect, it } from "bun:test";
import type { TripEntity } from "@/core/entity/tripEntity";
import {
  buildTripMapViewModel,
  hasValidCoordinate,
  mergeTripRouteFallback,
  selectTripForMap,
} from "@/hooks/tripMapModel";

function createTrip(overrides: Partial<TripEntity> = {}): TripEntity {
  return {
    id: "trip-1",
    name: "Rota Centro",
    reasonOfCancellation: null,
    students: 12,
    latitude: -3.735,
    longitude: -38.53,
    createdAt: "2026-01-01T00:00:00.000Z",
    bus: {
      id: "bus-1",
      driver: { id: "driver-1", name: "Motorista", email: "driver@example.com" },
      prefectureId: "prefecture-1",
      capacity: 40,
      plate: "ABC1D23",
    },
    route: {
      id: "route-1",
      name: "Rota Centro",
      shift: "MORNING",
      going: "06:00",
      returning: "12:00",
      goingFinish: "07:00",
      returnFinish: "13:00",
      boardPoints: [
        {
          id: "board-1",
          name: "Praça Central",
          latitude: -3.7319,
          longitude: -38.5267,
        },
      ],
      institutions: [
        {
          id: "institution-1",
          name: "Escola Central",
          latitude: -3.7354,
          longitude: -38.5312,
        },
      ],
    },
    actualStatus: "Em andamento",
    tripStatus: [
      {
        id: "status-1",
        progress: "STARTED",
        delay: "PUNCTUAL",
        description: "Viagem iniciada",
        createdAt: "2026-01-01T06:00:00.000Z",
      },
    ],
    ...overrides,
  };
}

describe("modelo do mapa da viagem", () => {
  it("prioriza viagem ativa, depois última acessada e depois viagem vinculada", () => {
    const activeTrip = createTrip({ id: "active" });
    const lastAccessedTrip = createTrip({ id: "last-accessed", tripStatus: [] });
    const linkedTrip = createTrip({ id: "linked", tripStatus: [] });

    expect(selectTripForMap([linkedTrip, activeTrip], "last-accessed")).toEqual({
      source: "active",
      trip: activeTrip,
    });
    expect(selectTripForMap([linkedTrip, lastAccessedTrip], "last-accessed")).toEqual({
      source: "last-accessed",
      trip: lastAccessedTrip,
    });
    expect(selectTripForMap([linkedTrip], "missing")).toEqual({
      source: "linked",
      trip: linkedTrip,
    });
    expect(selectTripForMap([], null)).toBeNull();
    expect(lastAccessedTrip.id).toBe("last-accessed");
  });

  it("mantém coordenadas de rota separadas da polilinha viária do OSRM", () => {
    const trip = createTrip();
    const viewModel = buildTripMapViewModel({ selectionSource: "linked", trip });

    expect(viewModel.routeCoordinates).toHaveLength(2);
    expect(viewModel.routePolylineCoordinates).toEqual([]);
    expect(viewModel.hasRouteGeographicData).toBe(true);
    expect(viewModel.hasGeographicData).toBe(true);
  });

  it("usa a geometria do OSRM quando ela possui pontos suficientes", () => {
    const trip = createTrip();
    const routePolylineCoordinates = [
      { latitude: -3.7319, longitude: -38.5267 },
      { latitude: -3.7332, longitude: -38.5281 },
      { latitude: -3.7354, longitude: -38.5312 },
    ];

    expect(
      buildTripMapViewModel({ routePolylineCoordinates, selectionSource: "active", trip })
        .routePolylineCoordinates,
    ).toEqual(routePolylineCoordinates);
  });

  it("rejeita coordenadas inválidas ou zeradas", () => {
    expect(hasValidCoordinate(-3.73, -38.52)).toBe(true);
    expect(hasValidCoordinate(91, -38.52)).toBe(false);
    expect(hasValidCoordinate(-3.73, 181)).toBe(false);
    expect(hasValidCoordinate(0, 0)).toBe(false);
  });

  it("recupera pontos da listagem quando os detalhes não os retornam", () => {
    const listTrip = createTrip();
    const detailTrip = createTrip({
      route: { ...listTrip.route, boardPoints: [], institutions: [] },
    });

    expect(mergeTripRouteFallback(detailTrip, listTrip).route).toEqual(listTrip.route);
  });
});
