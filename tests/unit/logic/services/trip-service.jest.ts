import { describe, expect, it, jest } from "@jest/globals";
import { Mapper } from "@/core/mappers/mappers";
import { LocationSyncActiveTripService } from "@/core/service/locationSyncActiveTripService";
import { getRequiredAccessToken } from "@/core/service/sessionTokenService";
import { TripService } from "@/core/service/tripService";
import { TripRequest } from "@/http/request/tripRequest";

jest.mock("@/core/service/sessionTokenService", () => ({
  getRequiredAccessToken: jest.fn(),
}));

jest.mock("@/http/request/tripRequest", () => ({
  TripRequest: {
    getTrips: jest.fn(),
    initTrip: jest.fn(),
    joinTrip: jest.fn(),
  },
}));

jest.mock("@/core/service/locationSyncActiveTripService", () => ({
  LocationSyncActiveTripService: {
    updateFromTrip: jest.fn(),
  },
}));

jest.mock("@/core/mappers/mappers", () => ({
  Mapper: {
    trip: {
      toEntity: jest.fn(),
      toPageEntity: jest.fn(),
      toTripUserEntity: jest.fn(),
    },
  },
}));

const mockedGetRequiredAccessToken = jest.mocked(getRequiredAccessToken);
const mockedJoinTrip = jest.mocked(TripRequest.joinTrip);
const mockedGetTrips = jest.mocked(TripRequest.getTrips);
const mockedInitTrip = jest.mocked(TripRequest.initTrip);
const mockedUpdateFromTrip = jest.mocked(LocationSyncActiveTripService.updateFromTrip);
const mockedToTripUserEntity = jest.mocked(Mapper.trip.toTripUserEntity);
const mockedToPageEntity = jest.mocked(Mapper.trip.toPageEntity);
const mockedToEntity = jest.mocked(Mapper.trip.toEntity);

describe("Serviço de viagens", () => {
  const token = "token-de-teste";

  beforeEach(() => {
    jest.clearAllMocks();
    mockedGetRequiredAccessToken.mockResolvedValue(token);
    mockedUpdateFromTrip.mockResolvedValue(undefined);
  });

  it("converte o payload interno de entrada para o contrato HTTP", async () => {
    const tripUser = { id: "participation-1" } as never;
    mockedJoinTrip.mockResolvedValue({} as never);
    mockedToTripUserEntity.mockReturnValue(tripUser);

    await expect(
      TripService.joinTrip("trip-1", {
        boardPointId: "board-1",
        going: true,
        institutionId: "institution-1",
        returning: false,
      }),
    ).resolves.toBe(tripUser);
    expect(mockedJoinTrip).toHaveBeenCalledWith(token, "trip-1", {
      boardPointId: "board-1",
      going: true,
      institutionId: "institution-1",
      return_: false,
    });
  });

  it("obtém viagens paginadas e devolve a entidade de página", async () => {
    const page = { content: [], page: { number: 0 } } as never;
    mockedGetTrips.mockResolvedValue({} as never);
    mockedToPageEntity.mockReturnValue(page);

    await expect(TripService.getTrips({ page: 0, size: 10 })).resolves.toBe(page);
    expect(mockedGetTrips).toHaveBeenCalledWith(token, { page: 0, size: 10 });
    expect(mockedToPageEntity).toHaveBeenCalledWith({});
  });

  it("atualiza a viagem ativa após iniciar a viagem", async () => {
    const trip = { id: "trip-1" } as never;
    mockedInitTrip.mockResolvedValue({} as never);
    mockedToEntity.mockReturnValue(trip);

    await expect(
      TripService.initTrip("trip-1", { latitude: -3.73, longitude: -38.52 }),
    ).resolves.toBe(trip);
    expect(mockedInitTrip).toHaveBeenCalledWith(token, "trip-1", {
      latitude: -3.73,
      longitude: -38.52,
    });
    expect(mockedUpdateFromTrip).toHaveBeenCalledWith(trip);
  });

  it("não chama request quando a sessão não pode fornecer token", async () => {
    const error = new Error("sessão expirada");
    mockedGetRequiredAccessToken.mockRejectedValue(error);

    await expect(TripService.getTrips()).rejects.toBe(error);
    expect(mockedGetTrips).not.toHaveBeenCalled();
  });
});
