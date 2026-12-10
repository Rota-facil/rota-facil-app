import { describe, expect, it, jest } from "@jest/globals";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { TripEntity } from "@/core/entity/tripEntity";
import { RoutingService } from "@/core/service/routingService";
import { StorageService } from "@/core/service/storageService";
import { TripService } from "@/core/service/tripService";
import { useTripMap } from "@/hooks/useTripMap";

jest.mock("@/core/service/routingService", () => ({
  RoutingService: { calculateRoute: jest.fn() },
}));
jest.mock("@/core/service/storageService", () => ({
  STORAGE_KEYS: { LAST_ACCESSED_TRIP_ID: "last-accessed-trip-id" },
  StorageService: { get: jest.fn(), save: jest.fn() },
}));
jest.mock("@/core/service/tripService", () => ({
  TripService: { getMyTrips: jest.fn(), getTrip: jest.fn() },
}));
jest.mock("@/errors/handleError", () => ({ handleError: jest.fn() }));

const mockedRouting = jest.mocked(RoutingService);
const mockedStorage = jest.mocked(StorageService);
const mockedTripService = jest.mocked(TripService);

function createTrip(id: string, progress: "STARTED" | "FINISHED" = "STARTED") {
  return {
    id,
    latitude: -3.73,
    longitude: -38.52,
    tripStatus: [{ progress }],
    bus: { plate: "ABC-1234" },
    route: {
      boardPoints: [{ id: "board-1", name: "Ponto inicial", latitude: -3.73, longitude: -38.52 }],
      institutions: [{ id: "institution-1", name: "Escola", latitude: -3.74, longitude: -38.53 }],
    },
  } as unknown as TripEntity;
}

describe("useTripMap", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedStorage.get.mockResolvedValue(null);
    mockedStorage.save.mockResolvedValue(undefined);
    mockedRouting.calculateRoute.mockResolvedValue({
      coordinates: [
        { latitude: -3.73, longitude: -38.52 },
        { latitude: -3.74, longitude: -38.53 },
      ],
    } as never);
  });

  it("seleciona a viagem ativa e constrói a polilinha do mapa", async () => {
    const trip = createTrip("trip-1");
    mockedTripService.getMyTrips.mockResolvedValue([trip]);
    mockedTripService.getTrip.mockResolvedValue(trip);
    const { result, unmount } = await renderHook(() => useTripMap());

    await waitFor(() => expect(result.current.hasLoaded).toBe(true));

    expect(result.current.viewModel?.trip).toBe(trip);
    expect(result.current.viewModel?.selectionSource).toBe("active");
    expect(result.current.viewModel?.routePolylineCoordinates).toHaveLength(2);
    expect(result.current.error).toBeNull();
    unmount();
  });

  it("mantém mapa vazio quando não há viagem selecionável", async () => {
    mockedTripService.getMyTrips.mockResolvedValue([]);
    const { result, unmount } = await renderHook(() => useTripMap());

    await waitFor(() => expect(result.current.hasLoaded).toBe(true));

    expect(result.current.viewModel).toBeNull();
    expect(result.current.isLoading).toBe(false);
    expect(mockedTripService.getTrip).not.toHaveBeenCalled();
    unmount();
  });

  it("atualiza a viagem selecionada no refresh e persiste o identificador", async () => {
    const trip = createTrip("trip-1", "FINISHED");
    mockedStorage.get.mockResolvedValue("trip-1");
    mockedTripService.getMyTrips.mockResolvedValue([trip]);
    mockedTripService.getTrip.mockResolvedValue(trip);
    const { result, unmount } = await renderHook(() => useTripMap());

    await waitFor(() => expect(result.current.hasLoaded).toBe(true));
    await act(async () => {
      result.current.refreshTripMap();
      await Promise.resolve();
      await Promise.resolve();
    });
    await waitFor(() => expect(mockedTripService.getMyTrips).toHaveBeenCalledTimes(2));

    expect(result.current.viewModel?.selectionSource).toBe("last-accessed");
    expect(mockedStorage.save).not.toHaveBeenCalled();
    expect(mockedRouting.calculateRoute).toHaveBeenCalledTimes(1);
    unmount();
  });

  it("atualiza a posição em polling e tolera falha de atualização em segundo plano", async () => {
    jest.useFakeTimers();
    const trip = createTrip("trip-1");
    mockedTripService.getMyTrips.mockResolvedValue([trip]);
    mockedTripService.getTrip.mockResolvedValueOnce(trip).mockResolvedValue({
      ...trip,
      latitude: -3.75,
      longitude: -38.55,
    });
    const { result, unmount } = await renderHook(() => useTripMap());

    await waitFor(() => expect(result.current.hasLoaded).toBe(true));
    await act(async () => {
      jest.advanceTimersByTime(30_000);
      await Promise.resolve();
    });
    await waitFor(() => expect(result.current.viewModel?.trip.latitude).toBe(-3.75));

    mockedTripService.getTrip.mockRejectedValueOnce(new Error("Falha no polling"));
    await act(async () => {
      jest.advanceTimersByTime(30_000);
      await Promise.resolve();
    });
    expect(result.current.error).toBeNull();
    unmount();
    jest.useRealTimers();
  });

  it("expõe erro sem perder o estado carregado quando a API falha", async () => {
    mockedTripService.getMyTrips.mockRejectedValue(new Error("Falha no mapa"));
    const { result, unmount } = await renderHook(() => useTripMap());

    await waitFor(() => expect(result.current.hasLoaded).toBe(true));

    expect(result.current.error).toBe("Falha no mapa");
    expect(result.current.isLoading).toBe(false);
    unmount();
  });

  it("mantém o mapa sem polilinha quando o roteamento retorna vazio", async () => {
    const trip = createTrip("trip-1");
    mockedTripService.getMyTrips.mockResolvedValue([trip]);
    mockedTripService.getTrip.mockResolvedValue(trip);
    mockedRouting.calculateRoute.mockResolvedValue(null);
    const { result, unmount } = await renderHook(() => useTripMap());

    await waitFor(() => expect(result.current.hasLoaded).toBe(true));

    expect(result.current.viewModel?.routePolylineCoordinates).toEqual([]);
    expect(result.current.error).toBeNull();
    unmount();
  });

  it("recupera falha de rota e erro ao ler o último identificador", async () => {
    const trip = createTrip("trip-1");
    mockedTripService.getMyTrips.mockResolvedValue([trip]);
    mockedTripService.getTrip.mockResolvedValue(trip);
    mockedStorage.get.mockRejectedValue(new Error("Falha no storage"));
    mockedStorage.save.mockRejectedValue(new Error("Falha ao salvar"));
    mockedRouting.calculateRoute.mockRejectedValue(new Error("OSRM indisponível"));
    const { result, unmount } = await renderHook(() => useTripMap());

    await waitFor(() => expect(result.current.hasLoaded).toBe(true));

    expect(result.current.viewModel?.trip).toBe(trip);
    expect(result.current.error).toBeNull();
    unmount();
  });
});
