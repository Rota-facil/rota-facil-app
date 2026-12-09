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
});
