import { describe, expect, it, jest } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";
import type { EvaluationEntity } from "@/core/entity/evaluationEntity";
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

const mockedHandleError = jest.fn();

jest.mock("@/errors/handleError", () => ({
  handleError: (error: unknown) => mockedHandleError(error),
}));

const mockedTripService = jest.mocked(TripService);
const mockedLocation = jest.mocked(LocationTrackingService);
const mockedStorage = jest.mocked(StorageService);
type UseTripsResult = ReturnType<typeof useTrips>;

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

    expect(result.current.trips).toEqual([]);
    expect(result.current.myTrips).toEqual([]);
    expect(result.current.trip).toBeNull();
    expect(result.current.tripUser).toBeNull();
    expect(result.current.evaluation).toBeNull();
    expect(result.current.isLoading).toBe(false);

    await act(async () => {
      await result.current.loadTrips({ page: 0, size: 10 });
      await result.current.loadTrip(trip.id);
    });

    expect(result.current.trips).toEqual([trip]);
    expect(result.current.tripsPage).toBe(page.page);
    expect(result.current.trip).toBe(trip);
    expect(mockedStorage.save).toHaveBeenCalledWith("last-accessed-trip-id", trip.id);
    expect(result.current.error).toBeNull();

    const storageError = new Error("Falha ao persistir a viagem");
    mockedStorage.save.mockRejectedValueOnce(storageError);
    await act(async () => {
      await result.current.loadTrip(trip.id);
    });
    expect(mockedHandleError).toHaveBeenCalledWith(storageError);

    mockedTripService.getTrips.mockRejectedValue(new Error("Falha transitória"));
    await act(async () => {
      await result.current.loadTrips();
    });
    expect(result.current.error).toBe("Falha transitória");

    mockedTripService.getTrips.mockResolvedValue(page);
    await act(async () => {
      await result.current.loadTrips();
    });
    expect(result.current.error).toBeNull();
  });

  it("carrega minhas viagens e limpa o estado ao solicitar clearTrips", async () => {
    const trips = [{ id: "trip-1" }] as TripEntity[];
    const page = {
      content: trips,
      page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
    } as TripPageResultEntity;
    mockedTripService.getTrips.mockResolvedValue(page);
    mockedTripService.getMyTrips.mockResolvedValue(trips);
    const { result } = await renderHook(() => useTrips());

    await act(async () => {
      await result.current.loadTrips();
      await result.current.loadMyTrips();
    });
    expect(result.current.trips).toEqual(trips);
    expect(result.current.myTrips).toEqual(trips);

    mockedTripService.evaluateDriver.mockResolvedValue({
      note: 5,
      feedback: "Pontual",
    } as EvaluationEntity);
    await act(async () => {
      await result.current.evaluateDriver("driver-1", { note: 1, feedback: "Não avaliado" });
    });
    expect(result.current.evaluation).not.toBeNull();
    mockedTripService.evaluateDriver.mockRejectedValueOnce(new Error("Falha de avaliação"));
    await act(async () => {
      await result.current.evaluateDriver("driver-1", { note: 1, feedback: "Não avaliado" });
    });
    expect(result.current.evaluateDriverError).toBe("Falha de avaliação");
    mockedTripService.getMyTrips.mockRejectedValueOnce(new Error("Erro antes da limpeza"));
    await act(async () => {
      await result.current.loadMyTrips();
    });
    expect(result.current.error).toBe("Erro antes da limpeza");

    await act(async () => result.current.clearTrips());
    expect(result.current.myTrips).toEqual([]);
    expect(result.current.trips).toEqual([]);
    expect(result.current.tripsPage).toBeNull();
    expect(result.current.evaluation).toBeNull();
    expect(result.current.error).toBeNull();
    expect(result.current.evaluateDriverError).toBeNull();
  });

  it("mantém loading durante listagem pendente e trata falha sem mensagem", async () => {
    let resolveTrips: ((value: TripPageResultEntity) => void) | undefined;
    mockedTripService.getTrips.mockReturnValue(
      new Promise((resolve) => {
        resolveTrips = resolve;
      }),
    );
    const { result } = await renderHook(() => useTrips());

    let request: Promise<TripPageResultEntity | null> | undefined;
    await act(async () => {
      request = result.current.loadTrips();
    });
    expect(result.current.isLoading).toBe(true);

    await act(async () => {
      resolveTrips?.({
        content: [],
        page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
      });
      await request;
    });
    expect(result.current.isLoading).toBe(false);

    mockedTripService.getTrips.mockRejectedValue({ status: 503 });
    await act(async () => {
      await result.current.loadTrips();
    });
    expect(result.current.error).toBe("Não foi possível executar a ação da viagem.");
    expect(mockedHandleError).toHaveBeenCalledWith({ status: 503 });
  });

  it("mantém loading durante minhas viagens pendentes", async () => {
    let resolveTrips: ((value: TripEntity[]) => void) | undefined;
    mockedTripService.getMyTrips.mockReturnValue(
      new Promise((resolve) => {
        resolveTrips = resolve;
      }),
    );
    const { result } = await renderHook(() => useTrips());

    let request: Promise<TripEntity[] | null> | undefined;
    await act(async () => {
      request = result.current.loadMyTrips();
    });
    expect(result.current.isLoading).toBe(true);

    await act(async () => {
      resolveTrips?.([]);
      await request;
    });
    expect(result.current.isLoading).toBe(false);
  });

  it("trata falhas ao carregar minhas viagens e o detalhe da viagem", async () => {
    mockedTripService.getMyTrips.mockRejectedValue({ status: 503 });
    mockedTripService.getTrip.mockRejectedValue({ status: 404 });
    const { result } = await renderHook(() => useTrips());

    await act(async () => {
      await result.current.loadMyTrips();
      await result.current.loadTrip("trip-1");
    });

    expect(result.current.error).toBe("Não foi possível executar a ação da viagem.");
    expect(result.current.isLoading).toBe(false);
    expect(mockedHandleError).toHaveBeenCalledTimes(2);

    mockedTripService.getMyTrips.mockResolvedValue([]);
    await act(async () => {
      await result.current.loadMyTrips();
    });
    expect(result.current.error).toBeNull();
  });

  it("devolve mensagem padrão isoladamente para cada falha de viagem", async () => {
    const scenarios = [
      async (hook: { current: UseTripsResult }) => {
        mockedTripService.getMyTrips.mockRejectedValue({ status: 503 });
        await hook.current.loadMyTrips();
      },
      async (hook: { current: UseTripsResult }) => {
        mockedTripService.getTrip.mockRejectedValue({ status: 404 });
        await hook.current.loadTrip("trip-1");
      },
      async (hook: { current: UseTripsResult }) => {
        mockedTripService.joinTrip.mockRejectedValue({ status: 409 });
        await hook.current.joinTrip("trip-1", {
          boardPointId: "board-1",
          going: true,
          institutionId: "institution-1",
          returning: true,
        });
      },
      async (hook: { current: UseTripsResult }) => {
        mockedTripService.exitTrip.mockRejectedValue({ status: 409 });
        await hook.current.exitTrip("trip-1");
      },
      async (hook: { current: UseTripsResult }) => {
        mockedLocation.getCurrentLocation.mockRejectedValue({ status: 409 });
        await hook.current.checkInTrip("trip-1");
      },
    ];

    for (const runScenario of scenarios) {
      const { result } = await renderHook(() => useTrips());
      await act(async () => {
        await runScenario(result);
      });
      expect(result.current.error).toBe("Não foi possível executar a ação da viagem.");
    }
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

  it("mantém loading durante detalhe, entrada, saída, check-in e avaliação pendentes", async () => {
    let resolveTrip: ((value: TripEntity) => void) | undefined;
    mockedTripService.getTrip.mockReturnValue(
      new Promise((resolve) => {
        resolveTrip = resolve;
      }),
    );
    const { result } = await renderHook(() => useTrips());

    let loadTripRequest: Promise<TripEntity | null> | undefined;
    await act(async () => {
      loadTripRequest = result.current.loadTrip("trip-1");
    });
    expect(result.current.isLoading).toBe(true);
    await act(async () => {
      resolveTrip?.({ id: "trip-1" } as TripEntity);
      await loadTripRequest;
    });
    expect(result.current.isLoading).toBe(false);

    let resolveJoin: ((value: TripUserEntity) => void) | undefined;
    mockedTripService.joinTrip.mockReturnValue(
      new Promise((resolve) => {
        resolveJoin = resolve;
      }),
    );
    let joinRequest: Promise<TripUserEntity | null> | undefined;
    await act(async () => {
      joinRequest = result.current.joinTrip("trip-1", {
        boardPointId: "board-1",
        going: true,
        institutionId: "institution-1",
        returning: true,
      });
    });
    expect(result.current.isLoading).toBe(true);
    await act(async () => {
      resolveJoin?.({ id: "participation-1" } as TripUserEntity);
      await joinRequest;
    });
    expect(result.current.isLoading).toBe(false);

    let resolveExit: (() => void) | undefined;
    mockedTripService.exitTrip.mockReturnValue(
      new Promise((resolve) => {
        resolveExit = resolve;
      }),
    );
    let exitRequest: Promise<boolean> | undefined;
    await act(async () => {
      exitRequest = result.current.exitTrip("trip-1");
    });
    expect(result.current.isLoading).toBe(true);
    await act(async () => {
      resolveExit?.();
      await exitRequest;
    });
    expect(result.current.isLoading).toBe(false);

    let resolveLocation: ((value: UserLocationEntity) => void) | undefined;
    mockedLocation.getCurrentLocation.mockReturnValue(
      new Promise((resolve) => {
        resolveLocation = resolve;
      }),
    );
    let checkInRequest: Promise<boolean | null> | undefined;
    await act(async () => {
      checkInRequest = result.current.checkInTrip("trip-1");
    });
    expect(result.current.isLoading).toBe(true);
    await act(async () => {
      resolveLocation?.({
        accuracy: null,
        altitude: null,
        heading: null,
        latitude: -3.73,
        longitude: -38.52,
        speed: null,
        timestamp: 1,
      });
      await checkInRequest;
    });
    expect(result.current.isLoading).toBe(false);

    let resolveEvaluation: ((value: EvaluationEntity) => void) | undefined;
    mockedTripService.evaluateDriver.mockReturnValue(
      new Promise((resolve) => {
        resolveEvaluation = resolve;
      }),
    );
    let evaluationRequest: Promise<EvaluationEntity | null> | undefined;
    await act(async () => {
      evaluationRequest = result.current.evaluateDriver("driver-1", {
        note: 5,
        feedback: "Pontual",
      });
    });
    expect(result.current.isLoading).toBe(true);
    await act(async () => {
      resolveEvaluation?.({ note: 5, feedback: "Pontual" } as EvaluationEntity);
      await evaluationRequest;
    });
    expect(result.current.isLoading).toBe(false);
  });

  it("retorna falso quando a saída da viagem falha", async () => {
    mockedTripService.exitTrip.mockRejectedValue(new Error("Saída recusada"));
    const { result } = await renderHook(() => useTrips());
    let response = true;

    await act(async () => {
      response = await result.current.exitTrip("trip-1");
    });

    expect(response).toBe(false);
  });

  it("converte falha ao carregar a lista paginada em erro", async () => {
    mockedTripService.getTrips.mockRejectedValue(new Error("Falha ao listar viagens"));
    const { result } = await renderHook(() => useTrips());

    let response: TripPageResultEntity | null = null;
    await act(async () => {
      response = await result.current.loadTrips({ page: 0, size: 10 });
    });

    expect(response).toBeNull();
    expect(result.current.error).toBe("Falha ao listar viagens");
    expect(result.current.isLoading).toBe(false);
  });

  it("bloqueia entrada e check-in quando os documentos não estão elegíveis", async () => {
    const { result } = await renderHook(() => useTrips({ canPerformSensitiveActions: false }));

    await act(async () => {
      await result.current.joinTrip("trip-1", {
        boardPointId: "board-1",
        going: true,
        institutionId: "institution-1",
        returning: true,
      });
      await result.current.checkInTrip("trip-1");
    });

    expect(mockedTripService.joinTrip).not.toHaveBeenCalled();
    expect(mockedLocation.getCurrentLocation).not.toHaveBeenCalled();
    expect(mockedTripService.checkInTrip).not.toHaveBeenCalled();
    expect(result.current.tripUser).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });

  it("encerra o loading quando cada operação sensível é bloqueada", async () => {
    const { result } = await renderHook(() => useTrips({ canPerformSensitiveActions: false }));

    await act(async () => {
      await result.current.joinTrip("trip-1", {
        boardPointId: "board-1",
        going: true,
        institutionId: "institution-1",
        returning: true,
      });
    });
    expect(result.current.isLoading).toBe(false);

    await act(async () => {
      await result.current.checkInTrip("trip-1");
    });
    expect(result.current.isLoading).toBe(false);
  });

  it("expõe o bloqueio quando o check-in é a primeira ação sensível", async () => {
    const { result } = await renderHook(() => useTrips({ canPerformSensitiveActions: false }));

    await act(async () => {
      await result.current.checkInTrip("trip-1");
    });

    expect(result.current.error).toBe(
      "Envie e aguarde a aprovação do documento obrigatório antes de continuar.",
    );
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

    let exitResponse = false;
    await act(async () => {
      exitResponse = await result.current.exitTrip("trip-1");
    });
    expect(exitResponse).toBe(true);
    expect(result.current.tripUser).toBeNull();
  });

  it("converte falhas de entrada, saída e check-in em erro público", async () => {
    const error = new Error("Operação recusada");
    mockedTripService.joinTrip.mockRejectedValue(error);
    mockedTripService.exitTrip.mockRejectedValue(error);
    mockedLocation.getCurrentLocation.mockRejectedValue(error);
    const { result } = await renderHook(() => useTrips());

    await act(async () => {
      await result.current.joinTrip("trip-1", {
        boardPointId: "board-1",
        going: true,
        institutionId: "institution-1",
        returning: true,
      });
      await result.current.exitTrip("trip-1");
      await result.current.checkInTrip("trip-1");
    });

    expect(result.current.error).toBe("Operação recusada");
    expect(result.current.isLoading).toBe(false);
    expect(mockedHandleError).toHaveBeenCalledTimes(3);

    mockedTripService.checkInTrip.mockResolvedValue(undefined);
    mockedLocation.getCurrentLocation.mockResolvedValue({
      accuracy: null,
      altitude: null,
      heading: null,
      latitude: -3.73,
      longitude: -38.52,
      speed: null,
      timestamp: 1,
    });
    await act(async () => {
      await result.current.checkInTrip("trip-1");
    });
    expect(result.current.error).toBeNull();
  });

  it("limpa erros anteriores ao iniciar operações sensíveis e registra a falha da avaliação", async () => {
    const error = new Error("Operação recusada");
    mockedTripService.getTrip.mockRejectedValue(error);
    mockedTripService.joinTrip.mockRejectedValue(error);
    mockedTripService.exitTrip.mockRejectedValue(error);
    mockedLocation.getCurrentLocation.mockRejectedValue(error);
    mockedTripService.evaluateDriver.mockRejectedValue(error);
    const { result } = await renderHook(() => useTrips());

    await act(async () => {
      await result.current.loadTrip("trip-1");
      await result.current.joinTrip("trip-1", {
        boardPointId: "board-1",
        going: true,
        institutionId: "institution-1",
        returning: true,
      });
      await result.current.exitTrip("trip-1");
      await result.current.checkInTrip("trip-1");
      await result.current.evaluateDriver("driver-1", { note: 1, feedback: "Não avaliado" });
    });

    expect(result.current.error).toBe("Operação recusada");
    expect(result.current.evaluateDriverError).toBe("Operação recusada");
    expect(mockedHandleError).toHaveBeenCalledWith(error);

    mockedTripService.evaluateDriver.mockResolvedValue({
      note: 5,
      feedback: "Pontual",
    } as EvaluationEntity);
    await act(async () => {
      await result.current.evaluateDriver("driver-1", { note: 5, feedback: "Pontual" });
    });
    expect(result.current.error).toBeNull();
    expect(result.current.evaluateDriverError).toBeNull();
  });

  it("limpa o erro anterior antes de cada operação bem-sucedida", async () => {
    const trip = { id: "trip-1" } as TripEntity;
    const tripUser = { id: "participation-1" } as TripUserEntity;
    const evaluation = { note: 5, feedback: "Pontual" } as EvaluationEntity;
    const { result } = await renderHook(() => useTrips());

    mockedTripService.getMyTrips.mockRejectedValueOnce(new Error("Erro anterior"));
    await act(async () => {
      await result.current.loadMyTrips();
    });
    mockedTripService.getMyTrips.mockResolvedValueOnce([trip]);
    await act(async () => {
      await result.current.loadMyTrips();
    });
    expect(result.current.error).toBeNull();

    mockedTripService.getTrip.mockRejectedValueOnce(new Error("Erro anterior"));
    await act(async () => {
      await result.current.loadTrip("trip-1");
    });
    mockedTripService.getTrip.mockResolvedValueOnce(trip);
    await act(async () => {
      await result.current.loadTrip("trip-1");
    });
    expect(result.current.error).toBeNull();

    mockedTripService.joinTrip.mockRejectedValueOnce(new Error("Erro anterior"));
    await act(async () => {
      await result.current.joinTrip("trip-1", {
        boardPointId: "board-1",
        going: true,
        institutionId: "institution-1",
        returning: true,
      });
    });
    mockedTripService.joinTrip.mockResolvedValueOnce(tripUser);
    await act(async () => {
      await result.current.joinTrip("trip-1", {
        boardPointId: "board-1",
        going: true,
        institutionId: "institution-1",
        returning: true,
      });
    });
    expect(result.current.error).toBeNull();

    mockedTripService.exitTrip.mockRejectedValueOnce(new Error("Erro anterior"));
    await act(async () => {
      await result.current.exitTrip("trip-1");
    });
    mockedTripService.exitTrip.mockResolvedValueOnce(undefined);
    await act(async () => {
      await result.current.exitTrip("trip-1");
    });
    expect(result.current.error).toBeNull();

    mockedLocation.getCurrentLocation.mockRejectedValueOnce(new Error("Erro anterior"));
    await act(async () => {
      await result.current.checkInTrip("trip-1");
    });
    mockedLocation.getCurrentLocation.mockResolvedValueOnce({
      accuracy: null,
      altitude: null,
      heading: null,
      latitude: -3.73,
      longitude: -38.52,
      speed: null,
      timestamp: 1,
    });
    mockedTripService.checkInTrip.mockResolvedValueOnce(undefined);
    await act(async () => {
      await result.current.checkInTrip("trip-1");
    });
    expect(result.current.error).toBeNull();

    mockedTripService.evaluateDriver.mockRejectedValueOnce(new Error("Erro anterior"));
    await act(async () => {
      await result.current.evaluateDriver("driver-1", { note: 1, feedback: "Não avaliado" });
    });
    mockedTripService.evaluateDriver.mockResolvedValueOnce(evaluation);
    await act(async () => {
      await result.current.evaluateDriver("driver-1", { note: 5, feedback: "Pontual" });
    });
    expect(result.current.error).toBeNull();
    expect(result.current.evaluateDriverError).toBeNull();
  });

  it("registra a avaliação do motorista e limpa o estado da viagem", async () => {
    const evaluation = { note: 5, feedback: "Pontual" } as EvaluationEntity;
    const tripUser = { id: "participation-1" } as TripUserEntity;
    mockedTripService.joinTrip.mockResolvedValue(tripUser);
    mockedTripService.evaluateDriver.mockResolvedValue(evaluation);
    const { result } = await renderHook(() => useTrips());

    await act(async () => {
      await result.current.joinTrip("trip-1", {
        boardPointId: "board-1",
        going: true,
        institutionId: "institution-1",
        returning: true,
      });
      await result.current.evaluateDriver("driver-1", { note: 5, feedback: "Pontual" });
    });
    expect(result.current.evaluation).toBe(evaluation);
    expect(result.current.tripUser).toBe(tripUser);
    expect(result.current.evaluateDriverError).toBeNull();

    await act(async () => result.current.clearTrip());
    expect(result.current.evaluation).toBeNull();
    expect(result.current.tripUser).toBeNull();
    expect(result.current.evaluateDriverError).toBeNull();
  });

  it("limpa todos os dados da viagem ao executar clearTrip", async () => {
    const trip = { id: "trip-1" } as TripEntity;
    const tripUser = { id: "participation-1" } as TripUserEntity;
    mockedTripService.getTrip.mockResolvedValue(trip);
    mockedTripService.joinTrip.mockResolvedValue(tripUser);
    mockedTripService.evaluateDriver.mockResolvedValue({ note: 5 } as EvaluationEntity);
    const { result } = await renderHook(() => useTrips());

    await act(async () => {
      await result.current.loadTrip("trip-1");
      await result.current.joinTrip("trip-1", {
        boardPointId: "board-1",
        going: true,
        institutionId: "institution-1",
        returning: true,
      });
      await result.current.evaluateDriver("driver-1", { note: 5, feedback: "Pontual" });
    });

    await act(async () => result.current.clearTrip());
    expect(result.current.trip).toBeNull();
    expect(result.current.tripUser).toBeNull();
    expect(result.current.evaluation).toBeNull();
    expect(result.current.error).toBeNull();
    expect(result.current.evaluateDriverError).toBeNull();
  });

  it("expõe falha ao avaliar o motorista e limpa os erros ao limpar a viagem", async () => {
    mockedTripService.evaluateDriver.mockRejectedValue({ status: 422 });
    const { result } = await renderHook(() => useTrips());

    await act(async () => {
      await result.current.evaluateDriver("driver-1", { note: 1, feedback: "Não avaliado" });
    });
    expect(result.current.error).toBe("Não foi possível avaliar o motorista.");
    expect(result.current.evaluateDriverError).toBe("Não foi possível avaliar o motorista.");
    expect(mockedHandleError).toHaveBeenCalledTimes(1);

    await act(async () => result.current.clearTrip());
    expect(result.current.error).toBeNull();
    expect(result.current.evaluateDriverError).toBeNull();
  });
});
