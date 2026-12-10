import { describe, expect, it, jest } from "@jest/globals";

jest.mock("@/core/service/storageService", () => ({
  STORAGE_KEYS: { LOCATION_SYNC_QUEUE: "location-sync-queue" },
  StorageService: {
    get: jest.fn(),
    remove: jest.fn(),
    save: jest.fn(),
  },
}));

import { LocationSyncQueueService } from "@/core/service/locationSyncQueueService";
import { StorageService } from "@/core/service/storageService";

const storage = jest.mocked(StorageService);
const validItem = {
  attempts: 0,
  enqueuedAt: 100,
  id: "trip-1:100",
  location: {
    accuracy: null,
    altitude: null,
    heading: null,
    latitude: -3.73,
    longitude: -38.52,
    speed: null,
    timestamp: 100,
  },
  tripId: "trip-1",
};

describe("LocationSyncQueueService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    storage.get.mockResolvedValue(null);
    storage.save.mockResolvedValue(undefined);
    storage.remove.mockResolvedValue(undefined);
  });

  it("normaliza fila inválida, remove por viagem e evita operação vazia", async () => {
    storage.get.mockResolvedValueOnce([validItem, { invalid: true }]);
    expect(await LocationSyncQueueService.getQueue()).toEqual([validItem]);
    expect(storage.save).toHaveBeenCalled();
    storage.get.mockResolvedValueOnce("fila-inválida");
    expect(await LocationSyncQueueService.getQueue()).toEqual([]);
    expect(storage.remove).toHaveBeenCalled();
    storage.get.mockResolvedValueOnce([validItem]);
    expect(await LocationSyncQueueService.removeByTripId(" ")).toEqual([validItem]);
    expect(await LocationSyncQueueService.enqueue([])).toEqual([]);
  });
});
