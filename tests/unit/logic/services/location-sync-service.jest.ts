import { describe, expect, it, jest } from "@jest/globals";
import type { LocationBatchEntity } from "@/core/entity/userLocationEntity";
import { LocationSyncActiveTripService } from "@/core/service/locationSyncActiveTripService";
import { LocationSyncQueueService } from "@/core/service/locationSyncQueueService";
import { LocationSyncService } from "@/core/service/locationSyncService";
import { TripService } from "@/core/service/tripService";
import { HttpClientError, SoftError } from "@/errors/errors";

jest.mock("@/core/service/locationSyncActiveTripService", () => ({
  LocationSyncActiveTripService: { getActiveTripId: jest.fn() },
}));
jest.mock("@/core/service/locationSyncQueueService", () => ({
  LocationSyncQueueService: {
    getQueue: jest.fn(),
    enqueue: jest.fn(),
    reconcileProcessedItems: jest.fn(),
  },
}));
jest.mock("@/core/service/tripService", () => ({
  TripService: { processTripPosition: jest.fn() },
}));
jest.mock("@/errors/handleError", () => ({ handleError: jest.fn() }));

const mockedActiveTrip = jest.mocked(LocationSyncActiveTripService);
const mockedQueue = jest.mocked(LocationSyncQueueService);
const mockedTripService = jest.mocked(TripService);

const location = {
  accuracy: null,
  altitude: null,
  heading: null,
  latitude: -3.73,
  longitude: -38.52,
  speed: null,
  timestamp: 1,
};

function createItem(attempts = 0) {
  return {
    attempts,
    enqueuedAt: 1,
    id: "item-1",
    location,
    tripId: "trip-1",
  } as never;
}

describe("LocationSyncService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedActiveTrip.getActiveTripId.mockResolvedValue("trip-1");
    mockedQueue.getQueue.mockResolvedValue([]);
    mockedQueue.enqueue.mockResolvedValue([createItem()]);
    mockedQueue.reconcileProcessedItems.mockResolvedValue([]);
  });

  it("ignora lote vazio sem consultar a fila", async () => {
    const batch = { locations: [], receivedAt: 1 } as LocationBatchEntity;

    await expect(LocationSyncService.syncBatch(batch)).resolves.toEqual({
      pendingItems: 0,
      reason: "empty-batch",
      status: "skipped",
    });
    expect(mockedActiveTrip.getActiveTripId).not.toHaveBeenCalled();
  });

  it("mantém lote pendente quando não há viagem ativa", async () => {
    mockedActiveTrip.getActiveTripId.mockResolvedValue(null);
    mockedQueue.getQueue.mockResolvedValue([createItem()]);

    await expect(
      LocationSyncService.syncBatch({ locations: [location], receivedAt: 1 }),
    ).resolves.toEqual({ pendingItems: 1, reason: "missing-active-trip", status: "skipped" });
    expect(mockedQueue.enqueue).not.toHaveBeenCalled();
  });

  it("envia a fila e reconcilia itens sincronizados", async () => {
    const item = createItem();
    mockedQueue.getQueue.mockResolvedValue([item]);
    mockedTripService.processTripPosition.mockResolvedValue(undefined);

    await expect(LocationSyncService.flushPendingQueue()).resolves.toEqual({
      pendingItems: 0,
      status: "synced",
    });
    expect(mockedTripService.processTripPosition).toHaveBeenCalledWith({
      latitude: location.latitude,
      longitude: location.longitude,
      tripId: "trip-1",
    });
    expect(mockedQueue.reconcileProcessedItems).toHaveBeenCalled();
  });

  it("incrementa tentativas em erro recuperável e preserva falha de sessão", async () => {
    const item = createItem();
    mockedQueue.getQueue.mockResolvedValue([item]);
    mockedTripService.processTripPosition.mockRejectedValueOnce(new HttpClientError("rede"));

    await LocationSyncService.flushPendingQueue();
    expect(mockedQueue.reconcileProcessedItems).toHaveBeenCalledWith(expect.any(Set), [
      expect.objectContaining({ attempts: 1 }),
    ]);

    jest.clearAllMocks();
    mockedActiveTrip.getActiveTripId.mockResolvedValue("trip-1");
    mockedQueue.getQueue.mockResolvedValue([item]);
    mockedQueue.reconcileProcessedItems.mockResolvedValue([item]);
    mockedTripService.processTripPosition.mockRejectedValue(new SoftError("sem sessão"));
    await LocationSyncService.flushPendingQueue();
    expect(mockedQueue.reconcileProcessedItems).toHaveBeenCalledWith(expect.any(Set), [item]);
  });

  it("descarta item de outra viagem durante o flush", async () => {
    mockedActiveTrip.getActiveTripId.mockResolvedValue("other-trip");
    mockedQueue.getQueue.mockResolvedValue([createItem()]);

    await expect(LocationSyncService.flushPendingQueue()).resolves.toEqual({
      pendingItems: 0,
      status: "synced",
    });
    expect(mockedTripService.processTripPosition).not.toHaveBeenCalled();
  });
});
