import { describe, expect, it, jest } from "@jest/globals";
import { Mapper } from "@/core/mappers/mappers";
import { LocationSyncActiveTripService } from "@/core/service/locationSyncActiveTripService";
import { getRequiredAccessToken } from "@/core/service/sessionTokenService";
import { TripService } from "@/core/service/tripService";
import { TripRequest } from "@/http/request/tripRequest";
import { UserRequest } from "@/http/request/userRequest";

jest.mock("@/core/service/sessionTokenService", () => ({
  getRequiredAccessToken: jest.fn(),
}));

jest.mock("@/http/request/tripRequest", () => ({
  TripRequest: {
    exitTrip: jest.fn(),
    checkInTrip: jest.fn(),
    getTrips: jest.fn(),
    getMyTrips: jest.fn(),
    getTrip: jest.fn(),
    processTripPosition: jest.fn(),
    initTrip: jest.fn(),
    initTripReturn: jest.fn(),
    cancelTrip: jest.fn(),
    getTripStudents: jest.fn(),
    joinTrip: jest.fn(),
  },
}));

jest.mock("@/http/request/userRequest", () => ({
  UserRequest: { evaluateUser: jest.fn() },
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
      toEntityList: jest.fn(),
      toSimpleTripUserEntityList: jest.fn(),
    },
    evaluation: {
      toEntity: jest.fn(),
    },
  },
}));

const mockedGetRequiredAccessToken = jest.mocked(getRequiredAccessToken);
const mockedJoinTrip = jest.mocked(TripRequest.joinTrip);
const mockedExitTrip = jest.mocked(TripRequest.exitTrip);
const mockedCheckInTrip = jest.mocked(TripRequest.checkInTrip);
const mockedGetTrips = jest.mocked(TripRequest.getTrips);
const mockedGetMyTrips = jest.mocked(TripRequest.getMyTrips);
const mockedGetTrip = jest.mocked(TripRequest.getTrip);
const mockedProcessTripPosition = jest.mocked(TripRequest.processTripPosition);
const mockedInitTrip = jest.mocked(TripRequest.initTrip);
const mockedInitTripReturn = jest.mocked(TripRequest.initTripReturn);
const mockedCancelTrip = jest.mocked(TripRequest.cancelTrip);
const mockedGetTripStudents = jest.mocked(TripRequest.getTripStudents);
const mockedEvaluateUser = jest.mocked(UserRequest.evaluateUser);
const mockedUpdateFromTrip = jest.mocked(LocationSyncActiveTripService.updateFromTrip);
const mockedToTripUserEntity = jest.mocked(Mapper.trip.toTripUserEntity);
const mockedToPageEntity = jest.mocked(Mapper.trip.toPageEntity);
const mockedToEntity = jest.mocked(Mapper.trip.toEntity);
const mockedToEntityList = jest.mocked(Mapper.trip.toEntityList);
const mockedToSimpleTripUserEntityList = jest.mocked(Mapper.trip.toSimpleTripUserEntityList);
const mockedToEvaluationEntity = jest.mocked(Mapper.evaluation.toEntity);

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

  it("executa operações de viagem, estudantes e avaliações com token", async () => {
    const trip = { id: "trip-1" } as never;
    const trips = [trip] as never;
    const students = [{ id: "student-1" }] as never;
    const evaluation = { note: 5 } as never;
    mockedGetMyTrips.mockResolvedValue({} as never);
    mockedToEntityList.mockReturnValue(trips);
    mockedGetTrip.mockResolvedValue({} as never);
    mockedToEntity.mockReturnValue(trip);
    mockedProcessTripPosition.mockResolvedValue(undefined);
    mockedInitTripReturn.mockResolvedValue({} as never);
    mockedCancelTrip.mockResolvedValue({} as never);
    mockedGetTripStudents.mockResolvedValue([] as never);
    mockedToSimpleTripUserEntityList.mockReturnValue(students);
    mockedEvaluateUser.mockResolvedValue({} as never);
    mockedToEvaluationEntity.mockReturnValue(evaluation);

    await expect(TripService.exitTrip("trip-1")).resolves.toBeUndefined();
    await expect(
      TripService.checkInTrip("trip-1", { latitude: -3.73, longitude: -38.52 }),
    ).resolves.toBeUndefined();
    await expect(TripService.getMyTrips()).resolves.toBe(trips);
    await expect(TripService.getTrip("trip-1")).resolves.toBe(trip);
    await expect(
      TripService.processTripPosition({ tripId: "trip-1", latitude: -3.73, longitude: -38.52 }),
    ).resolves.toBeUndefined();
    await expect(TripService.initTripReturn("trip-1")).resolves.toBe(trip);
    await expect(TripService.cancelTrip("trip-1", { reasonOfCancellation: "Chuva" })).resolves.toBe(
      trip,
    );
    await expect(TripService.getTripStudents("trip-1")).resolves.toBe(students);
    await expect(
      TripService.evaluateStudent("student-1", { note: 5, feedback: "Pontual" }),
    ).resolves.toBe(evaluation);
    await expect(
      TripService.evaluateDriver("driver-1", { note: 5, feedback: "Pontual" }),
    ).resolves.toBe(evaluation);

    expect(mockedExitTrip).toHaveBeenCalledWith(token, "trip-1");
    expect(mockedCheckInTrip).toHaveBeenCalledWith(token, "trip-1", {
      latitude: -3.73,
      longitude: -38.52,
    });
    expect(mockedProcessTripPosition).toHaveBeenCalledWith(token, {
      tripId: "trip-1",
      latitude: -3.73,
      longitude: -38.52,
    });
    expect(mockedCancelTrip).toHaveBeenCalledWith(token, "trip-1", {
      reasonOfCancellation: "Chuva",
    });
    expect(mockedEvaluateUser).toHaveBeenCalledWith(token, {
      receiverId: "driver-1",
      feedback: "Pontual",
      note: 5,
    });
    expect(mockedEvaluateUser).toHaveBeenCalledWith(token, {
      receiverId: "student-1",
      feedback: "Pontual",
      note: 5,
    });
  });

  it("não chama request quando a sessão não pode fornecer token", async () => {
    const error = new Error("sessão expirada");
    mockedGetRequiredAccessToken.mockRejectedValue(error);

    await expect(TripService.getTrips()).rejects.toBe(error);
    expect(mockedGetTrips).not.toHaveBeenCalled();
  });
});
