import { describe, expect, it, jest } from "@jest/globals";

jest.mock("@/core/service/locationSyncActiveTripService", () => ({
  LocationSyncActiveTripService: { getActiveTripId: jest.fn() },
}));
jest.mock("@/core/service/locationSyncQueueService", () => ({
  LocationSyncQueueService: {
    enqueue: jest.fn(),
    getQueue: jest.fn(),
    reconcileProcessedItems: jest.fn(),
  },
  createPendingLocationSyncItem: jest.fn(
    (tripId: string, location: { timestamp: number }, enqueuedAt: number) => ({
      attempts: 0,
      enqueuedAt,
      id: `${tripId}:${location.timestamp}`,
      location,
      tripId,
    }),
  ),
}));
jest.mock("@/core/service/tripService", () => ({
  TripService: { processTripPosition: jest.fn() },
}));
jest.mock("@/errors/handleError", () => ({ handleError: jest.fn() }));

import { LocationSyncActiveTripService } from "@/core/service/locationSyncActiveTripService";
import { LocationSyncQueueService } from "@/core/service/locationSyncQueueService";
import { LocationSyncService } from "@/core/service/locationSyncService";
import { TripService } from "@/core/service/tripService";
import { HttpClientError, HttpServerError, SoftError } from "@/errors/errors";
import { handleError } from "@/errors/handleError";

const mockQueue = jest.mocked(LocationSyncQueueService);
const mockActiveTrip = jest.mocked(LocationSyncActiveTripService);
const mockProcessTripPosition = jest.mocked(TripService.processTripPosition);
const mockHandleError = jest.mocked(handleError);

const location = {
  accuracy: 1,
  altitude: null,
  heading: null,
  latitude: -3.73,
  longitude: -38.52,
  speed: null,
  timestamp: 100,
};

function item(overrides: Record<string, unknown> = {}) {
  return { attempts: 0, enqueuedAt: 100, id: "item-1", location, tripId: "trip-1", ...overrides };
}

describe("LocationSyncService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockActiveTrip.getActiveTripId.mockResolvedValue("trip-1");
    mockQueue.getQueue.mockResolvedValue([]);
    mockQueue.reconcileProcessedItems.mockResolvedValue([]);
    mockProcessTripPosition.mockResolvedValue(undefined);
  });

  it("ignora lote vazio ou sem viagem ativa", async () => {
    expect(await LocationSyncService.syncBatch({ locations: [], receivedAt: 100 })).toEqual({
      pendingItems: 0,
      reason: "empty-batch",
      status: "skipped",
    });
    mockActiveTrip.getActiveTripId.mockResolvedValueOnce(null);
    mockQueue.getQueue.mockResolvedValueOnce([item()]);
    expect(await LocationSyncService.syncBatch({ locations: [location], receivedAt: 100 })).toEqual(
      {
        pendingItems: 1,
        reason: "missing-active-trip",
        status: "skipped",
      },
    );
  });

  it("sincroniza, mantém sessão pendente e reprocessa erros temporários", async () => {
    mockQueue.getQueue.mockResolvedValueOnce([item()]);
    expect(await LocationSyncService.flushPendingQueue()).toEqual({
      pendingItems: 0,
      status: "synced",
    });
    mockQueue.getQueue.mockResolvedValueOnce([item()]);
    mockProcessTripPosition.mockRejectedValueOnce(new SoftError("sessão ausente"));
    mockQueue.reconcileProcessedItems.mockResolvedValueOnce([item()]);
    expect(await LocationSyncService.flushPendingQueue()).toEqual({
      pendingItems: 1,
      status: "queued",
    });
    mockQueue.getQueue.mockResolvedValueOnce([item()]);
    mockProcessTripPosition.mockRejectedValueOnce(new HttpClientError("timeout"));
    mockQueue.reconcileProcessedItems.mockResolvedValueOnce([item({ attempts: 1 })]);
    expect(await LocationSyncService.flushPendingQueue()).toEqual({
      pendingItems: 1,
      status: "queued",
    });
  });

  it("descarta item de outra viagem, limite de tentativas e falha permanente", async () => {
    mockQueue.getQueue.mockResolvedValueOnce([item({ tripId: "other-trip" })]);
    expect(await LocationSyncService.flushPendingQueue()).toEqual({
      pendingItems: 0,
      status: "synced",
    });
    mockQueue.getQueue.mockResolvedValueOnce([item({ attempts: 3 })]);
    expect(await LocationSyncService.flushPendingQueue()).toEqual({
      pendingItems: 0,
      status: "synced",
    });
    mockQueue.getQueue.mockResolvedValueOnce([item()]);
    mockProcessTripPosition.mockRejectedValueOnce(new HttpServerError("bad request", 400));
    expect(await LocationSyncService.flushPendingQueue()).toEqual({
      pendingItems: 0,
      status: "synced",
    });
    expect(mockHandleError).toHaveBeenCalled();
  });
});
