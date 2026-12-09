import { describe, expect, it, jest } from "@jest/globals";
import type { PendingLocationSyncItem } from "@/core/entity/locationSyncEntity";
import type { UserLocationEntity } from "@/core/entity/userLocationEntity";
import {
  createPendingLocationSyncItem,
  LocationSyncQueueService,
} from "@/core/service/locationSyncQueueService";
import { STORAGE_KEYS, StorageService } from "@/core/service/storageService";

jest.mock("@/core/service/storageService", () => ({
  STORAGE_KEYS: { LOCATION_SYNC_QUEUE: "location_sync_queue" },
  StorageService: {
    get: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  },
}));

const getStorage = jest.mocked(StorageService.get);
const saveStorage = jest.mocked(StorageService.save);
const removeStorage = jest.mocked(StorageService.remove);

const location: UserLocationEntity = {
  accuracy: 5,
  altitude: null,
  heading: null,
  latitude: -3.73,
  longitude: -38.52,
  speed: null,
  timestamp: 1_700_000_000_000,
};

function pendingItem(tripId = "trip-1", currentLocation = location): PendingLocationSyncItem {
  return createPendingLocationSyncItem(tripId, currentLocation, 1_700_000_000_100);
}

describe("Fila persistida de sincronização de localização", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getStorage.mockResolvedValue([]);
    saveStorage.mockResolvedValue(undefined);
    removeStorage.mockResolvedValue(undefined);
  });

  it("cria identificador determinístico a partir da viagem e localização", () => {
    expect(pendingItem().id).toBe("trip-1:1700000000000:-3.73:-38.52");
    expect(pendingItem().attempts).toBe(0);
  });

  it("remove itens persistidos inválidos antes de devolvê-los", async () => {
    const validItem = pendingItem();
    getStorage.mockResolvedValue([
      validItem,
      { ...validItem, id: "", attempts: -1 },
      { invalid: true },
    ]);

    await expect(LocationSyncQueueService.getQueue()).resolves.toEqual([validItem]);
    expect(saveStorage).toHaveBeenCalledWith(STORAGE_KEYS.LOCATION_SYNC_QUEUE, [validItem]);
  });

  it("não duplica item já enfileirado", async () => {
    const item = pendingItem();
    getStorage.mockResolvedValue([item]);

    await expect(LocationSyncQueueService.enqueue([item])).resolves.toEqual([item]);
    expect(saveStorage).toHaveBeenCalledWith(STORAGE_KEYS.LOCATION_SYNC_QUEUE, [item]);
  });

  it("remove todos os itens de uma viagem normalizada", async () => {
    const first = pendingItem("trip-1");
    const second = pendingItem("trip-2");
    getStorage.mockResolvedValue([first, second]);

    await expect(LocationSyncQueueService.removeByTripId("  trip-1 ")).resolves.toEqual([second]);
    expect(saveStorage).toHaveBeenCalledWith(STORAGE_KEYS.LOCATION_SYNC_QUEUE, [second]);
  });

  it("reconcilia itens processados e mantém os demais", async () => {
    const processed = pendingItem("trip-1");
    const untouched = pendingItem("trip-2");
    const retry = { ...processed, attempts: 1 };
    getStorage.mockResolvedValue([processed, untouched]);

    await expect(
      LocationSyncQueueService.reconcileProcessedItems(new Set([processed.id]), [retry]),
    ).resolves.toEqual([retry, untouched]);
    expect(saveStorage).toHaveBeenCalledWith(STORAGE_KEYS.LOCATION_SYNC_QUEUE, [retry, untouched]);
  });

  it("limpa a chave persistida", async () => {
    await LocationSyncQueueService.clear();

    expect(removeStorage).toHaveBeenCalledWith(STORAGE_KEYS.LOCATION_SYNC_QUEUE);
  });
});
