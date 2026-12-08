import { describe, expect, it, jest } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";
import { TripService } from "@/core/service/tripService";
import { useDriverTrips } from "@/hooks/useDriverTrips";
import { useTrips } from "@/hooks/useTrips";

jest.mock("@/core/service/tripService", () => ({
  TripService: {
    joinTrip: jest.fn(),
    initTrip: jest.fn(),
    initTripReturn: jest.fn(),
  },
}));

jest.mock("@/core/service/locationPermissionService", () => ({
  LocationPermissionService: {
    requestTripStartPermission: jest.fn(),
  },
}));

jest.mock("@/core/service/locationTrackingService", () => ({
  LocationTrackingService: {
    getCurrentLocation: jest.fn(),
    getStatus: jest.fn(),
    start: jest.fn(),
  },
}));

jest.mock("@/core/service/storageService", () => ({
  STORAGE_KEYS: { LAST_ACCESSED_TRIP_ID: "last-accessed-trip-id" },
  StorageService: { save: jest.fn() },
}));

jest.mock("@/errors/handleError", () => ({
  handleError: jest.fn(),
}));

const mockedTripService = jest.mocked(TripService);

describe("ações sensíveis", () => {
  it("não envia entrada na viagem quando os documentos não estão aprovados", async () => {
    const { result } = await renderHook(() => useTrips({ canPerformSensitiveActions: false }));

    let response: unknown;
    await act(async () => {
      response = await result.current.joinTrip("trip-1", {
        boardPointId: "board-point-1",
        going: true,
        institutionId: "institution-1",
        returning: true,
      });
    });

    expect(response).toBeNull();
    expect(mockedTripService.joinTrip).not.toHaveBeenCalled();
    expect(result.current.error).toContain("documento obrigatório");
  });

  it("não inicia a viagem do motorista quando os documentos não estão aprovados", async () => {
    const { result } = await renderHook(() =>
      useDriverTrips({ canPerformSensitiveActions: false }),
    );

    let response: unknown;
    await act(async () => {
      response = await result.current.initTrip("trip-1");
    });

    expect(response).toBeNull();
    expect(mockedTripService.initTrip).not.toHaveBeenCalled();
    expect(result.current.initTripError).toContain("documento obrigatório");
  });
});
