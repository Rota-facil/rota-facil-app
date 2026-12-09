import { describe, expect, it, jest } from "@jest/globals";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { TripEntity } from "@/core/entity/tripEntity";
import type { UserEntity } from "@/core/entity/userEntity";
import { useHome } from "@/hooks/useHome";
import { useNotifications } from "@/hooks/useNotifications";
import { useTrips } from "@/hooks/useTrips";
import { useUser } from "@/hooks/useUser";

jest.mock("@/hooks/useNotifications", () => ({ useNotifications: jest.fn() }));
jest.mock("@/hooks/useTrips", () => ({ useTrips: jest.fn() }));
jest.mock("@/hooks/useUser", () => ({ useUser: jest.fn() }));

const mockedUseNotifications = jest.mocked(useNotifications);
const mockedUseTrips = jest.mocked(useTrips);
const mockedUseUser = jest.mocked(useUser);

describe("useHome", () => {
  const user = { id: "user-1", role: "STUDENT" } as UserEntity;
  const activeTrip = {
    id: "active-trip",
    tripStatus: [{ progress: "STARTED" }],
  } as TripEntity;
  const linkedTrip = {
    id: "linked-trip",
    tripStatus: [{ progress: "FINISHED" }],
  } as unknown as TripEntity;

  beforeEach(() => {
    jest.clearAllMocks();
    const loadUser = jest.fn<() => Promise<UserEntity | null>>().mockResolvedValue(user);
    const loadMyTrips = jest
      .fn<() => Promise<TripEntity[]>>()
      .mockResolvedValue([linkedTrip, activeTrip]);
    const loadNotifications = jest.fn<() => Promise<unknown>>().mockResolvedValue(undefined);
    mockedUseUser.mockReturnValue({
      error: null,
      isLoading: false,
      loadUser,
      user,
    } as never);
    mockedUseTrips.mockReturnValue({
      error: null,
      isLoading: false,
      loadMyTrips,
      myTrips: [linkedTrip, activeTrip],
    } as never);
    mockedUseNotifications.mockReturnValue({
      error: null,
      isLoading: false,
      loadNotifications,
      notifications: [],
    } as never);
  });

  it("carrega a Home e prioriza a viagem ativa", async () => {
    const { result } = await renderHook(() => useHome("STUDENT"));

    await waitFor(() => expect(result.current.hasLoaded).toBe(true));

    expect(result.current.currentTrip).toBe(activeTrip);
    expect(result.current.expectedRole).toBe("STUDENT");
    expect(result.current.isLoading).toBe(false);
  });

  it.each([
    "STARTED",
    "RETURN_STARTED",
    "INSTITUTION_ARRIVAL",
    "BOARD_POINT_ARRIVAL",
  ] as const)("considera o progresso %s como viagem ativa", async (progress) => {
    const trip = { id: `trip-${progress}`, tripStatus: [{ progress }] } as TripEntity;
    const inactiveTrip = {
      id: "inactive-trip",
      tripStatus: [{ progress: "FINISHED" }],
    } as unknown as TripEntity;
    mockedUseTrips.mockReturnValue({
      error: null,
      isLoading: false,
      loadMyTrips: jest.fn<() => Promise<TripEntity[]>>().mockResolvedValue([inactiveTrip, trip]),
      myTrips: [inactiveTrip, trip],
    } as never);

    const { result } = await renderHook(() => useHome("STUDENT"));

    await waitFor(() => expect(result.current.hasLoaded).toBe(true));

    expect(result.current.currentTrip).toBe(trip);
  });

  it("mantém a primeira viagem quando não há progresso atual", async () => {
    const tripWithoutStatus = {
      id: "trip-without-status",
      tripStatus: [],
    } as unknown as TripEntity;
    mockedUseTrips.mockReturnValue({
      error: null,
      isLoading: false,
      loadMyTrips: jest.fn<() => Promise<TripEntity[]>>().mockResolvedValue([tripWithoutStatus]),
      myTrips: [tripWithoutStatus],
    } as never);

    const { result } = await renderHook(() => useHome("STUDENT"));

    await waitFor(() => expect(result.current.hasLoaded).toBe(true));

    expect(result.current.currentTrip).toBe(tripWithoutStatus);
  });

  it("recalcula a viagem atual quando a lista muda", async () => {
    const firstTrip = { id: "first-trip", tripStatus: [] } as unknown as TripEntity;
    const secondTrip = { id: "second-trip", tripStatus: [] } as unknown as TripEntity;
    mockedUseTrips.mockReturnValue({
      error: null,
      isLoading: false,
      loadMyTrips: jest.fn<() => Promise<TripEntity[]>>().mockResolvedValue([firstTrip]),
      myTrips: [firstTrip],
    } as never);
    const { result, rerender } = await renderHook(() => useHome("STUDENT"));

    await waitFor(() => expect(result.current.hasLoaded).toBe(true));
    mockedUseTrips.mockReturnValue({
      error: null,
      isLoading: false,
      loadMyTrips: jest.fn<() => Promise<TripEntity[]>>().mockResolvedValue([secondTrip]),
      myTrips: [secondTrip],
    } as never);
    await act(async () => {
      rerender({});
    });

    expect(result.current.currentTrip).toBe(secondTrip);
  });

  it("mantém a Home em carregamento enquanto a carga inicial está pendente", async () => {
    let resolveUser: ((value: UserEntity) => void) | undefined;
    const loadUser = jest.fn<() => Promise<UserEntity | null>>().mockReturnValue(
      new Promise((resolve) => {
        resolveUser = resolve;
      }),
    );
    mockedUseUser.mockReturnValue({ error: null, isLoading: true, loadUser, user: null } as never);

    const { result } = await renderHook(() => useHome("STUDENT"));

    expect(result.current.hasLoaded).toBe(false);
    expect(result.current.isRefreshing).toBe(false);

    await act(async () => {
      resolveUser?.(user);
    });
    await waitFor(() => expect(result.current.hasLoaded).toBe(true));
  });

  it("não carrega viagens ou notificações quando o papel não corresponde", async () => {
    const loadUser = jest.fn<() => Promise<UserEntity | null>>().mockResolvedValue({
      ...user,
      role: "DRIVER",
    });
    const loadMyTrips = jest.fn<() => Promise<TripEntity[]>>().mockResolvedValue([]);
    const loadNotifications = jest.fn<() => Promise<unknown>>().mockResolvedValue(undefined);
    mockedUseUser.mockReturnValue({
      error: null,
      isLoading: false,
      loadUser,
      user: null,
    } as never);
    mockedUseTrips.mockReturnValue({
      error: null,
      isLoading: false,
      loadMyTrips,
      myTrips: [],
    } as never);
    mockedUseNotifications.mockReturnValue({
      error: null,
      isLoading: false,
      loadNotifications,
      notifications: [],
    } as never);

    const { result } = await renderHook(() => useHome("STUDENT"));
    await waitFor(() => expect(result.current.hasLoaded).toBe(true));

    expect(loadMyTrips).not.toHaveBeenCalled();
    expect(loadNotifications).not.toHaveBeenCalled();
  });

  it("não carrega dados dependentes quando não há usuário autenticado", async () => {
    const loadUser = jest.fn<() => Promise<UserEntity | null>>().mockResolvedValue(null);
    const loadMyTrips = jest.fn<() => Promise<TripEntity[]>>().mockResolvedValue([]);
    const loadNotifications = jest.fn<() => Promise<unknown>>().mockResolvedValue(undefined);
    mockedUseUser.mockReturnValue({
      error: "Sessão indisponível",
      isLoading: false,
      loadUser,
      user: null,
    } as never);
    mockedUseTrips.mockReturnValue({
      error: "Falha de viagens",
      isLoading: true,
      loadMyTrips,
      myTrips: [],
    } as never);
    mockedUseNotifications.mockReturnValue({
      error: "Falha de avisos",
      isLoading: true,
      loadNotifications,
      notifications: [{ id: "notification-1" }],
    } as never);

    const { result } = await renderHook(() => useHome("STUDENT"));
    await waitFor(() => expect(result.current.hasLoaded).toBe(true));

    expect(result.current.error).toBe("Sessão indisponível");
    expect(result.current.isLoading).toBe(true);
    expect(result.current.isNotificationsLoading).toBe(true);
    expect(result.current.notificationsError).toBe("Falha de avisos");
    expect(result.current.notifications).toEqual([{ id: "notification-1" }]);
    expect(loadMyTrips).not.toHaveBeenCalled();
    expect(loadNotifications).not.toHaveBeenCalled();
  });

  it("expõe o erro de viagens quando o usuário está válido e a carga falha", async () => {
    const loadUser = jest.fn<() => Promise<UserEntity | null>>().mockResolvedValue(user);
    const loadMyTrips = jest.fn<() => Promise<TripEntity[]>>().mockResolvedValue([]);
    const loadNotifications = jest.fn<() => Promise<unknown>>().mockResolvedValue(undefined);
    mockedUseUser.mockReturnValue({
      error: null,
      isLoading: false,
      loadUser,
      user,
    } as never);
    mockedUseTrips.mockReturnValue({
      error: "Falha de viagens",
      isLoading: false,
      loadMyTrips,
      myTrips: [],
    } as never);
    mockedUseNotifications.mockReturnValue({
      error: null,
      isLoading: false,
      loadNotifications,
      notifications: [],
    } as never);

    const { result } = await renderHook(() => useHome("STUDENT"));
    await waitFor(() => expect(result.current.hasLoaded).toBe(true));

    expect(result.current.error).toBe("Falha de viagens");
    expect(loadMyTrips).toHaveBeenCalledTimes(1);
    expect(loadNotifications).toHaveBeenCalledWith({ page: 0, size: 3 });
  });

  it("executa reload no modo refresh e preserva o estado de carregamento", async () => {
    const loadUser = jest.fn<() => Promise<UserEntity | null>>().mockResolvedValue(user);
    const loadMyTrips = jest.fn<() => Promise<TripEntity[]>>().mockResolvedValue([]);
    const loadNotifications = jest.fn<() => Promise<unknown>>().mockResolvedValue(undefined);
    mockedUseUser.mockReturnValue({
      error: null,
      isLoading: false,
      loadUser,
      user,
    } as never);
    mockedUseTrips.mockReturnValue({
      error: null,
      isLoading: false,
      loadMyTrips,
      myTrips: [],
    } as never);
    mockedUseNotifications.mockReturnValue({
      error: null,
      isLoading: false,
      loadNotifications,
      notifications: [],
    } as never);

    const { result } = await renderHook(() => useHome("STUDENT"));
    await waitFor(() => expect(result.current.hasLoaded).toBe(true));

    await act(async () => {
      await result.current.reload();
    });

    expect(loadUser).toHaveBeenCalledTimes(2);
    expect(loadMyTrips).toHaveBeenCalledTimes(2);
    expect(loadNotifications).toHaveBeenCalledWith({ page: 0, size: 3 });
    expect(result.current.isRefreshing).toBe(false);
  });

  it("expõe o estado de refresh enquanto a recarga está pendente", async () => {
    let resolveRefresh: ((value: UserEntity) => void) | undefined;
    const loadUser = jest
      .fn<() => Promise<UserEntity | null>>()
      .mockResolvedValueOnce(user)
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveRefresh = resolve;
        }),
      );
    mockedUseUser.mockReturnValue({ error: null, isLoading: false, loadUser, user } as never);

    const { result } = await renderHook(() => useHome("STUDENT"));
    await waitFor(() => expect(result.current.hasLoaded).toBe(true));

    let refresh: Promise<void> | undefined;
    await act(async () => {
      refresh = result.current.reload();
    });
    expect(result.current.isRefreshing).toBe(true);

    await act(async () => {
      resolveRefresh?.(user);
      await refresh;
    });
    expect(result.current.isRefreshing).toBe(false);
  });

  it("reinicia a carga quando o papel esperado muda", async () => {
    const driver = { id: "driver-1", role: "DRIVER" } as UserEntity;
    let resolveDriver: ((value: UserEntity) => void) | undefined;
    const loadUser = jest
      .fn<() => Promise<UserEntity | null>>()
      .mockResolvedValueOnce(user)
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveDriver = resolve;
        }),
      );
    const loadMyTrips = jest.fn<() => Promise<TripEntity[]>>().mockResolvedValue([]);
    const loadNotifications = jest.fn<() => Promise<unknown>>().mockResolvedValue(undefined);
    mockedUseUser.mockReturnValue({ error: null, isLoading: false, loadUser, user } as never);
    mockedUseTrips.mockReturnValue({
      error: null,
      isLoading: false,
      loadMyTrips,
      myTrips: [],
    } as never);
    mockedUseNotifications.mockReturnValue({
      error: null,
      isLoading: false,
      loadNotifications,
      notifications: [],
    } as never);

    const { result, rerender } = await renderHook(
      ({ role }: { role: "STUDENT" | "DRIVER" }) => useHome(role),
      {
        initialProps: { role: "STUDENT" },
      },
    );
    await waitFor(() => expect(result.current.hasLoaded).toBe(true));

    await act(async () => {
      rerender({ role: "DRIVER" });
    });
    expect(result.current.hasLoaded).toBe(false);
    expect(loadUser).toHaveBeenCalledTimes(2);

    await act(async () => {
      resolveDriver?.(driver);
    });
    await waitFor(() => expect(result.current.hasLoaded).toBe(true));
    expect(loadMyTrips).toHaveBeenCalledTimes(2);
    expect(loadNotifications).toHaveBeenCalledTimes(2);
  });
});
