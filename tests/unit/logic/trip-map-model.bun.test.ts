import { describe, expect, it } from "bun:test";
import type { TripEntity } from "@/core/entity/tripEntity";
import {
  buildTripMapViewModel,
  formatTripTime,
  getTripTimeLabel,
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

  it("cobre retorno, foco de rota, câmera e ausência de dados geográficos", () => {
    const returnTrip = createTrip({
      latitude: 0,
      longitude: 0,
      bus: { ...createTrip().bus, plate: "" },
      tripStatus: [{ ...createTrip().tripStatus[0], progress: "RETURN_STARTED" }],
    });
    const viewModel = buildTripMapViewModel({ trip: returnTrip, selectionSource: "active" });

    expect(viewModel.routeFocus).toEqual({ label: "Retorno para", value: "Praça Central" });
    expect(getTripTimeLabel(returnTrip)).toBe("12:00 - 13:00");
    expect(viewModel.camera).not.toBeNull();
    expect(viewModel.busCoordinate).toBeNull();
    expect(viewModel.hasBusLocation).toBe(false);
    expect(viewModel.points.some((point) => point.kind === "bus")).toBe(false);
  });

  it("seleciona foco final ou institucional e normaliza horários ausentes", () => {
    const finishedTrip = createTrip({
      tripStatus: [{ ...createTrip().tripStatus[0], progress: "RETURN_FINISHED" }],
    });
    expect(
      buildTripMapViewModel({ trip: finishedTrip, selectionSource: "linked" }).routeFocus,
    ).toEqual({
      label: "Destino final",
      value: "Praça Central",
    });

    const institutionTrip = createTrip({
      tripStatus: [{ ...createTrip().tripStatus[0], progress: "INSTITUTION_ARRIVAL" }],
      route: { ...createTrip().route, boardPoints: [] },
    });
    expect(
      buildTripMapViewModel({ trip: institutionTrip, selectionSource: "linked" }).routeFocus,
    ).toEqual({
      label: "Instituição",
      value: "Escola Central",
    });
    expect(formatTripTime("" as string)).toBe("Não informado");
    expect(formatTripTime("indefinido")).toBe("indefinido");
    const waitingReturnTrip = createTrip({
      tripStatus: [{ ...createTrip().tripStatus[0], progress: "STARTED_FINISHED" }],
    });
    expect(selectTripForMap([waitingReturnTrip], null)?.source).toBe("active");
    expect(selectTripForMap([finishedTrip], null)?.source).toBe("linked");
  });

  it("calcula níveis de zoom para extensões geográficas e ignora pontos inválidos", () => {
    for (const [delta, zoom] of [
      [2, 8],
      [0.5, 10],
      [0.1, 12],
      [0.03, 13],
      [0.01, 15],
    ] as const) {
      const trip = createTrip({
        latitude: 0,
        longitude: 0,
        route: {
          ...createTrip().route,
          boardPoints: [{ ...createTrip().route.boardPoints[0], latitude: 1, longitude: 1 }],
          institutions: [
            { ...createTrip().route.institutions[0], latitude: 1 + delta, longitude: 1 },
          ],
        },
      });
      expect(buildTripMapViewModel({ selectionSource: "linked", trip }).camera?.zoom).toBe(zoom);
    }

    const invalidTrip = createTrip({
      latitude: Number.NaN,
      longitude: Number.POSITIVE_INFINITY,
      route: {
        ...createTrip().route,
        boardPoints: [{ ...createTrip().route.boardPoints[0], latitude: 91, longitude: 181 }],
        institutions: [],
      },
    });
    const viewModel = buildTripMapViewModel({ selectionSource: "linked", trip: invalidTrip });
    expect(viewModel.camera).toBeNull();
    expect(viewModel.points).toEqual([]);
    expect(viewModel.hasGeographicData).toBe(false);
  });
});
