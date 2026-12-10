import { describe, expect, it, jest } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";
import type { SimpleTripUserEntity, TripEntity } from "@/core/entity/tripEntity";
import type { UserLocationEntity } from "@/core/entity/userLocationEntity";
import { LocationPermissionService } from "@/core/service/locationPermissionService";
import { LocationTrackingService } from "@/core/service/locationTrackingService";
import { TripService } from "@/core/service/tripService";
import { useDriverTrips } from "@/hooks/useDriverTrips";

jest.mock("@/core/service/tripService", () => ({
  TripService: {
    initTrip: jest.fn(),
    initTripReturn: jest.fn(),
    cancelTrip: jest.fn(),
    processTripPosition: jest.fn(),
    getTripStudents: jest.fn(),
    evaluateStudent: jest.fn(),
  },
}));

jest.mock("@/core/service/locationPermissionService", () => ({
  LocationPermissionService: { requestTripStartPermission: jest.fn() },
}));

jest.mock("@/core/service/locationTrackingService", () => ({
  LocationTrackingService: {
    getCurrentLocation: jest.fn(),
    getStatus: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
  },
}));

jest.mock("@/errors/handleError", () => ({ handleError: jest.fn() }));

const mockedTripService = jest.mocked(TripService);
const mockedPermission = jest.mocked(LocationPermissionService);
const mockedTracking = jest.mocked(LocationTrackingService);

describe("useDriverTrips", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedPermission.requestTripStartPermission.mockResolvedValue({
      servicesEnabled: true,
      foreground: "granted",
      background: "granted",
      canAskForeground: true,
      canAskBackground: true,
    });
    mockedTracking.getCurrentLocation.mockResolvedValue({
      accuracy: null,
      altitude: null,
      heading: null,
      latitude: -3.73,
      longitude: -38.52,
      speed: null,
      timestamp: 1,
    } satisfies UserLocationEntity);
    mockedTracking.getStatus.mockResolvedValue({ isRegistered: false, status: "idle" });
    mockedTracking.start.mockResolvedValue({ isRegistered: true, status: "tracking" });
    mockedTracking.stop.mockResolvedValue({ isRegistered: false, status: "idle" });
    mockedTripService.initTrip.mockResolvedValue({ id: "trip-default" } as TripEntity);
    mockedTripService.initTripReturn.mockResolvedValue({ id: "trip-default" } as TripEntity);
  });

  it("inicia a viagem com localização e começa o rastreamento", async () => {
    const trip = { id: "trip-1" } as TripEntity;
    mockedTripService.initTrip.mockResolvedValue(trip);
    const { result } = await renderHook(() => useDriverTrips());

    let response: TripEntity | null = null;
    await act(async () => {
      response = await result.current.initTrip(trip.id);
    });

    expect(response).toBe(trip);
    expect(mockedTripService.initTrip).toHaveBeenCalledWith(trip.id, {
      latitude: -3.73,
      longitude: -38.52,
    });
    expect(mockedTracking.start).toHaveBeenCalledTimes(1);
    expect(result.current.trip).toBe(trip);
  });

  it("expõe falha ao iniciar viagem e mantém os erros da operação", async () => {
    mockedTripService.initTrip.mockRejectedValue(new Error("Falha ao iniciar"));
    const { result } = await renderHook(() => useDriverTrips());

    await act(async () => {
      await result.current.initTrip("trip-1");
    });

    expect(result.current.error).toBe("Falha ao iniciar");
    expect(result.current.initTripError).toBe("Falha ao iniciar");
    expect(result.current.isLoading).toBe(false);
  });

  it("não inicia a viagem quando a permissão de localização está bloqueada", async () => {
    mockedPermission.requestTripStartPermission.mockResolvedValue({
      servicesEnabled: true,
      foreground: "denied",
      background: "granted",
      canAskForeground: false,
      canAskBackground: true,
    });
    const { result } = await renderHook(() => useDriverTrips());

    let response: TripEntity | null = null;
    await act(async () => {
      response = await result.current.initTrip("trip-1");
    });

    expect(response).toBeNull();
    expect(mockedTripService.initTrip).not.toHaveBeenCalled();
    expect(result.current.initTripError).toContain("configurações");
  });

  it("diferencia serviços desativados e permissões que ainda podem ser solicitadas", async () => {
    mockedPermission.requestTripStartPermission.mockResolvedValueOnce({
      servicesEnabled: false,
      foreground: "granted",
      background: "granted",
      canAskForeground: true,
      canAskBackground: true,
    });
    const first = await renderHook(() => useDriverTrips());
    await act(async () => {
      await first.result.current.initTrip("trip-1");
    });
    expect(first.result.current.initTripError).toContain("Ative a localização");

    mockedPermission.requestTripStartPermission.mockResolvedValueOnce({
      servicesEnabled: true,
      foreground: "denied",
      background: "granted",
      canAskForeground: true,
      canAskBackground: true,
    });
    const second = await renderHook(() => useDriverTrips());
    await act(async () => {
      await second.result.current.initTrip("trip-1");
    });
    expect(second.result.current.initTripError).toContain("Permita a localização enquanto usa");

    mockedPermission.requestTripStartPermission.mockResolvedValueOnce({
      servicesEnabled: true,
      foreground: "granted",
      background: "denied",
      canAskForeground: true,
      canAskBackground: true,
    });
    const third = await renderHook(() => useDriverTrips());
    await act(async () => {
      await third.result.current.initTrip("trip-1");
    });
    expect(third.result.current.initTripError).toContain("segundo plano");
  });

  it("traduz estados indisponível, erro e idle do rastreamento", async () => {
    mockedTracking.start.mockResolvedValueOnce({ isRegistered: false, status: "unavailable" });
    const unavailable = await renderHook(() => useDriverTrips());
    await act(async () => {
      await unavailable.result.current.initTrip("trip-1");
    });
    expect(unavailable.result.current.initTripError).toContain("indisponível");

    mockedTracking.start.mockResolvedValueOnce({ isRegistered: false, status: "error" });
    const failed = await renderHook(() => useDriverTrips());
    await act(async () => {
      await failed.result.current.initTrip("trip-1");
    });
    expect(failed.result.current.initTripError).toContain("rastreamento");
  });

  it("interrompe o rastreamento iniciado quando o retorno falha", async () => {
    mockedTripService.initTripReturn.mockRejectedValue(new Error("Falha no retorno"));
    const { result } = await renderHook(() => useDriverTrips());

    await act(async () => {
      await result.current.initTripReturn("trip-1");
    });

    expect(mockedTracking.stop).toHaveBeenCalledTimes(1);
    expect(result.current.initTripError).toBe("Falha no retorno");
    expect(result.current.isLoading).toBe(false);
  });

  it("inicia retorno quando a preparação de rastreamento está válida", async () => {
    const trip = { id: "trip-1" } as TripEntity;
    mockedTracking.getStatus.mockResolvedValue({ isRegistered: true, status: "tracking" });
    mockedTripService.initTripReturn.mockResolvedValue(trip);
    const { result } = await renderHook(() => useDriverTrips());

    await act(async () => {
      await result.current.initTripReturn("trip-1");
    });

    expect(result.current.trip).toBe(trip);
    expect(mockedTracking.stop).not.toHaveBeenCalled();
  });

  it("bloqueia ações sensíveis sem documentos aprovados", async () => {
    const { result } = await renderHook(() =>
      useDriverTrips({ canPerformSensitiveActions: false }),
    );

    await act(async () => {
      await result.current.initTrip("trip-1");
      await result.current.initTripReturn("trip-1");
    });

    expect(result.current.error).toContain("documento");
    expect(mockedTripService.initTrip).not.toHaveBeenCalled();
    expect(mockedTripService.initTripReturn).not.toHaveBeenCalled();
  });

  it("cancela viagem e limpa o erro ao recuperar a operação", async () => {
    const trip = { id: "trip-1" } as TripEntity;
    mockedTripService.cancelTrip.mockResolvedValue(trip);
    const { result } = await renderHook(() => useDriverTrips());

    await act(async () => {
      await result.current.cancelTrip("trip-1", { reasonOfCancellation: "Chuva" });
    });
    expect(result.current.trip).toBe(trip);
    expect(result.current.cancelTripError).toBeNull();

    mockedTripService.cancelTrip.mockRejectedValue(new Error("Falha ao cancelar"));
    await act(async () => {
      await result.current.cancelTrip("trip-1", { reasonOfCancellation: "Chuva" });
    });
    expect(result.current.cancelTripError).toBe("Falha ao cancelar");
  });

  it("carrega estudantes sem alterar loading quando a chamada é silenciosa", async () => {
    const students = [{ id: "student-1" }] as SimpleTripUserEntity[];
    mockedTripService.getTripStudents.mockResolvedValue(students);
    const { result } = await renderHook(() => useDriverTrips());

    await act(async () => {
      await result.current.loadTripStudents("trip-1", { silent: true });
    });

    expect(result.current.students).toEqual(students);
    expect(result.current.isLoading).toBe(false);
    expect(mockedTripService.getTripStudents).toHaveBeenCalledWith("trip-1");
  });

  it("envia posição e devolve falso quando o processamento falha", async () => {
    mockedTripService.processTripPosition.mockRejectedValue(new Error("Falha de rede"));
    const { result } = await renderHook(() => useDriverTrips());

    let response = true;
    await act(async () => {
      response = await result.current.sendTripPosition({
        tripId: "trip-1",
        latitude: -3.73,
        longitude: -38.52,
      });
    });

    expect(response).toBe(false);
    expect(result.current.error).toBe("Falha de rede");
    expect(result.current.isProcessingPosition).toBe(false);
  });

  it("envia posição com sucesso e finaliza o loading", async () => {
    mockedTripService.processTripPosition.mockResolvedValue(undefined);
    const { result } = await renderHook(() => useDriverTrips());

    let response = false;
    await act(async () => {
      response = await result.current.sendTripPosition({
        tripId: "trip-1",
        latitude: -3.73,
        longitude: -38.52,
      });
    });
    expect(response).toBe(true);
    expect(result.current.isProcessingPosition).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("carrega estudantes, trata falha e avalia estudante", async () => {
    const students = [{ id: "student-1" }] as SimpleTripUserEntity[];
    const evaluation = { note: 5 } as never;
    mockedTripService.getTripStudents.mockResolvedValue(students);
    mockedTripService.evaluateStudent.mockResolvedValue(evaluation);
    const { result } = await renderHook(() => useDriverTrips());

    await act(async () => {
      await result.current.loadTripStudents("trip-1");
      await result.current.evaluateStudent("student-1", { note: 5, feedback: "Pontual" });
    });
    expect(result.current.students).toEqual(students);
    expect(result.current.evaluation).toBe(evaluation);

    mockedTripService.getTripStudents.mockRejectedValue(new Error("Falha nos estudantes"));
    await act(async () => {
      await result.current.loadTripStudents("trip-1");
    });
    expect(result.current.error).toBe("Falha nos estudantes");
  });

  it("limpa o estado da viagem do motorista após erro e avaliação", async () => {
    mockedTripService.evaluateStudent.mockRejectedValue(new Error("Falha na avaliação"));
    const { result } = await renderHook(() => useDriverTrips());

    await act(async () => {
      await result.current.evaluateStudent("student-1", { note: 1, feedback: "Não avaliado" });
    });
    expect(result.current.evaluateStudentError).toBe("Falha na avaliação");

    await act(async () => result.current.clearDriverTrip());
    expect(result.current.trip).toBeNull();
    expect(result.current.students).toEqual([]);
    expect(result.current.evaluation).toBeNull();
    expect(result.current.error).toBeNull();
    expect(result.current.evaluateStudentError).toBeNull();
  });
});
