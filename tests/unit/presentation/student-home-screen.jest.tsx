import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, waitFor } from "@testing-library/react-native";

const mockPush = jest.fn();
const mockReload = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
const mockLoadTripStudents = jest
  .fn<(tripId: string, options?: { silent?: boolean }) => Promise<null>>()
  .mockResolvedValue(null);

jest.mock("@expo/vector-icons", () => ({ MaterialIcons: () => null }));
jest.mock("expo-router", () => ({ Redirect: () => null, useRouter: () => ({ push: mockPush }) }));
jest.mock("@/hooks/useHome", () => ({ useHome: jest.fn() }));
jest.mock("@/hooks/useDriverTrips", () => ({ useDriverTrips: jest.fn() }));
jest.mock("@/presentation/student/components/organisms/studentHomeExperience", () => {
  const { Pressable, Text, View } = require("react-native");
  return {
    StudentHomeExperience: (props: {
      onOpenCheckIn: () => void;
      onOpenMap: () => void;
      onOpenTripDetails: () => void;
      onOpenTrips: () => void;
    }) => (
      <View>
        <Pressable onPress={props.onOpenTrips}>
          <Text>trips</Text>
        </Pressable>
        <Pressable onPress={props.onOpenTripDetails}>
          <Text>details</Text>
        </Pressable>
        <Pressable onPress={props.onOpenCheckIn}>
          <Text>checkin</Text>
        </Pressable>
        <Pressable onPress={props.onOpenMap}>
          <Text>map</Text>
        </Pressable>
      </View>
    ),
    StudentHomeHeader: ({ onOpenNotifications }: { onOpenNotifications: () => void }) => (
      <Pressable onPress={onOpenNotifications}>
        <Text>notifications</Text>
      </Pressable>
    ),
  };
});
jest.mock("@/presentation/shared/components/organisms/homeNotifications", () => ({
  HomeNotifications: ({ onViewAll }: { onViewAll: () => void }) => {
    const { Pressable, Text } = require("react-native");
    return (
      <Pressable onPress={onViewAll}>
        <Text>all notifications</Text>
      </Pressable>
    );
  },
}));

import type { TripEntity } from "@/core/entity/tripEntity";
import type { UserEntity } from "@/core/entity/userEntity";
import { useDriverTrips } from "@/hooks/useDriverTrips";
import { useHome } from "@/hooks/useHome";
import StudentHomeScreen from "@/presentation/student/screens/StudentHomeScreen";

const mockUseHome = jest.mocked(useHome);
const mockUseDriverTrips = jest.mocked(useDriverTrips);
const user = {
  id: "user-1",
  name: "Ana",
  email: "ana@test.com",
  role: "STUDENT",
  prefecture: { name: "Prefeitura" },
} as UserEntity;
const trip = { id: "trip-1", bus: { driver: { id: "driver-1" } } } as TripEntity;

function setState(overrides: Record<string, unknown> = {}) {
  mockUseHome.mockReturnValue({
    currentTrip: null,
    error: null,
    expectedRole: "STUDENT",
    hasLoaded: true,
    isLoading: false,
    isNotificationsLoading: false,
    isRefreshing: false,
    notifications: [],
    notificationsError: null,
    reload: mockReload,
    user,
    ...overrides,
  } as ReturnType<typeof useHome>);
  mockUseDriverTrips.mockReturnValue({
    isLoading: false,
    loadTripStudents: mockLoadTripStudents,
    students: [],
  } as unknown as ReturnType<typeof useDriverTrips>);
}

describe("StudentHomeScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setState();
  });

  it("exibe loading e erro de conta com retry", async () => {
    setState({ hasLoaded: false, isLoading: true });
    const loading = await render(<StudentHomeScreen />);
    expect(loading.getByText("Carregando sua Home...")).toBeTruthy();
    setState({ user: null, error: "Falha ao carregar" });
    const error = await render(<StudentHomeScreen />);
    await fireEvent.press(error.getByText("Tentar novamente"));
    expect(mockReload).toHaveBeenCalled();
  });

  it("abre viagens, detalhes, check-in, mapa e notificações", async () => {
    setState({ currentTrip: trip });
    const view = await render(<StudentHomeScreen />);
    await waitFor(() =>
      expect(mockLoadTripStudents).toHaveBeenCalledWith("trip-1", { silent: true }),
    );
    await fireEvent.press(view.getByText("trips"));
    await fireEvent.press(view.getByText("details"));
    await fireEvent.press(view.getByText("checkin"));
    await fireEvent.press(view.getByText("map"));
    await fireEvent.press(view.getByText("notifications"));
    await fireEvent.press(view.getByText("all notifications"));
    expect(mockPush).toHaveBeenCalled();
  });
});
