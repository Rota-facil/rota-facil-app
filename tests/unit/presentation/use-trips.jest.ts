import { describe, expect, it, jest } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";
import type { TripEntity, TripPageResultEntity, TripUserEntity } from "@/core/entity/tripEntity";
import type { UserLocationEntity } from "@/core/entity/userLocationEntity";
import { LocationTrackingService } from "@/core/service/locationTrackingService";
import { StorageService } from "@/core/service/storageService";
import { TripService } from "@/core/service/tripService";
import { useTrips } from "@/hooks/useTrips";

jest.mock("@/core/service/tripService", () => ({
  TripService: {
    getTrips: jest.fn(),
    getMyTrips: jest.fn(),
    getTrip: jest.fn(),
    joinTrip: jest.fn(),
    exitTrip: jest.fn(),
    checkInTrip: jest.fn(),
    evaluateDriver: jest.fn(),
  },
}));

jest.mock("@/core/service/locationTrackingService", () => ({
  LocationTrackingService: { getCurrentLocation: jest.fn() },
}));

jest.mock("@/core/service/storageService", () => ({
  STORAGE_KEYS: { LAST_ACCESSED_TRIP_ID: "last-accessed-trip-id" },
  StorageService: { save: jest.fn() },
}));

jest.mock("@/errors/handleError", () => ({ handleError: jest.fn() }));

const mockedTripService = jest.mocked(TripService);
const mockedLocation = jest.mocked(LocationTrackingService);
const mockedStorage = jest.mocked(StorageService);

describe("useTrips", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedStorage.save.mockResolvedValue(undefined);
    mockedLocation.getCurrentLocation.mockResolvedValue({
      accuracy: null,
      altitude: null,
      heading: null,
      latitude: -3.73,
      longitude: -38.52,
      speed: null,
      timestamp: 1,
    } satisfies UserLocationEntity);
  });

  it("carrega a página de viagens e persiste a viagem acessada", async () => {
    const trip = { id: "trip-1" } as TripEntity;
    const page = {
      content: [trip],
      page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
    } as TripPageResultEntity;
    mockedTripService.getTrips.mockResolvedValue(page);
    mockedTripService.getTrip.mockResolvedValue(trip);
    const { result } = await renderHook(() => useTrips());

    await act(async () => {
      await result.current.loadTrips({ page: 0, size: 10 });
      await result.current.loadTrip(trip.id);
    });

    expect(result.current.trips).toEqual([trip]);
    expect(result.current.tripsPage).toBe(page.page);
    expect(result.current.trip).toBe(trip);
    expect(mockedStorage.save).toHaveBeenCalledWith("last-accessed-trip-id", trip.id);
    expect(result.current.error).toBeNull();
  });

  it("carrega minhas viagens e limpa o estado ao solicitar clearTrips", async () => {
    const trips = [{ id: "trip-1" }] as TripEntity[];
    mockedTripService.getMyTrips.mockResolvedValue(trips);
    const { result } = await renderHook(() => useTrips());

    await act(async () => {
      await result.current.loadMyTrips();
    });
    expect(result.current.myTrips).toEqual(trips);

    await act(async () => result.current.clearTrips());
    expect(result.current.myTrips).toEqual([]);
    expect(result.current.tripsPage).toBeNull();
  });

  it("faz check-in usando a localização atual", async () => {
    mockedTripService.checkInTrip.mockResolvedValue(undefined);
    const { result } = await renderHook(() => useTrips());

    let response: boolean | null = null;
    await act(async () => {
      response = await result.current.checkInTrip("trip-1");
    });

    expect(response).toBe(true);
    expect(mockedTripService.checkInTrip).toHaveBeenCalledWith("trip-1", {
      latitude: -3.73,
      longitude: -38.52,
    });
  });

  it("converte falhas de carregamento em estado de erro", async () => {
    mockedTripService.getMyTrips.mockRejectedValue(new Error("Falha de rede"));
    const { result } = await renderHook(() => useTrips());

    let response: TripEntity[] | null = null;
    await act(async () => {
      response = await result.current.loadMyTrips();
    });

    expect(response).toBeNull();
    expect(result.current.error).toBe("Falha de rede");
    expect(result.current.isLoading).toBe(false);
  });

  it("atualiza a participação e encerra a viagem", async () => {
    const tripUser = { id: "participation-1" } as TripUserEntity;
    mockedTripService.joinTrip.mockResolvedValue(tripUser);
    mockedTripService.exitTrip.mockResolvedValue(undefined);
    const { result } = await renderHook(() => useTrips());

    await act(async () => {
      await result.current.joinTrip("trip-1", {
        boardPointId: "board-1",
        going: true,
        institutionId: "institution-1",
        returning: true,
      });
    });
    expect(result.current.tripUser).toBe(tripUser);

    await act(async () => {
      await result.current.exitTrip("trip-1");
    });
    expect(result.current.tripUser).toBeNull();
  });
});
