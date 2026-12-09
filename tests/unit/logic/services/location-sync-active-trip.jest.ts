import { describe, expect, it, jest } from "@jest/globals";
import type { TripEntity } from "@/core/entity/tripEntity";
import { LocationSyncActiveTripService } from "@/core/service/locationSyncActiveTripService";
import { LocationSyncQueueService } from "@/core/service/locationSyncQueueService";
import { LocationTrackingService } from "@/core/service/locationTrackingService";
import { StorageService } from "@/core/service/storageService";

jest.mock("@/core/service/storageService", () => ({
  STORAGE_KEYS: { LOCATION_SYNC_ACTIVE_TRIP_ID: "active-trip-id" },
  StorageService: { get: jest.fn(), save: jest.fn(), remove: jest.fn() },
}));
jest.mock("@/core/service/locationSyncQueueService", () => ({
  LocationSyncQueueService: { removeByTripId: jest.fn() },
}));
jest.mock("@/core/service/locationTrackingService", () => ({
  LocationTrackingService: { stop: jest.fn() },
}));

const mockedStorage = jest.mocked(StorageService);
const mockedQueue = jest.mocked(LocationSyncQueueService);
const mockedTracking = jest.mocked(LocationTrackingService);

function createTrip(id: string, progress: "STARTED" | "FINISHED") {
  return { id, tripStatus: [{ progress }] } as unknown as TripEntity;
}

describe("LocationSyncActiveTripService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedStorage.save.mockResolvedValue(undefined);
    mockedStorage.remove.mockResolvedValue(undefined);
    mockedStorage.get.mockResolvedValue("trip-1");
    mockedQueue.removeByTripId.mockResolvedValue([]);
    mockedTracking.stop.mockResolvedValue({ isRegistered: false, status: "idle" });
  });

  it("normaliza e persiste identificador válido, ignorando vazio", async () => {
    await LocationSyncActiveTripService.setActiveTripId("  trip-1  ");
    expect(mockedStorage.save).toHaveBeenCalledWith("active-trip-id", "trip-1");

    jest.clearAllMocks();
    await LocationSyncActiveTripService.setActiveTripId("   ");
    expect(mockedStorage.save).not.toHaveBeenCalled();
  });

  it("registra viagem ativa e limpa recursos quando ela termina", async () => {
    await LocationSyncActiveTripService.updateFromTrip(createTrip("trip-1", "STARTED"));
    expect(mockedStorage.save).toHaveBeenCalledWith("active-trip-id", "trip-1");

    jest.clearAllMocks();
    mockedStorage.get.mockResolvedValue("trip-1");
    await LocationSyncActiveTripService.updateFromTrip(createTrip("trip-1", "FINISHED"));
    expect(mockedStorage.remove).toHaveBeenCalledWith("active-trip-id");
    expect(mockedQueue.removeByTripId).toHaveBeenCalledWith("trip-1");
    expect(mockedTracking.stop).toHaveBeenCalledTimes(1);
  });

  it("não limpa recursos de outra viagem encerrada", async () => {
    mockedStorage.get.mockResolvedValue("other-trip");
    await LocationSyncActiveTripService.updateFromTrip(createTrip("trip-1", "FINISHED"));

    expect(mockedStorage.remove).not.toHaveBeenCalled();
    expect(mockedQueue.removeByTripId).not.toHaveBeenCalled();
    expect(mockedTracking.stop).not.toHaveBeenCalled();
  });
});
