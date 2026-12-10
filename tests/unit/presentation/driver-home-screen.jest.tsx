import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, waitFor } from "@testing-library/react-native";
import type { TripEntity } from "@/core/entity/tripEntity";

const mockPush = jest.fn();
const mockReload = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
const mockLoadTripStudents = jest
  .fn<(tripId: string, options?: { silent?: boolean }) => Promise<null>>()
  .mockResolvedValue(null);
const mockInitTrip = jest.fn<() => Promise<TripEntity | null>>().mockResolvedValue(null);
const mockInitTripReturn = jest.fn<() => Promise<TripEntity | null>>().mockResolvedValue(null);

jest.mock("@expo/vector-icons", () => ({ MaterialIcons: () => null }));
jest.mock("expo-router", () => ({ Redirect: () => null, useRouter: () => ({ push: mockPush }) }));
jest.mock("@/hooks/useHome", () => ({ useHome: jest.fn() }));
jest.mock("@/hooks/useDriverTrips", () => ({ useDriverTrips: jest.fn() }));
jest.mock("@/hooks/useDocumentEligibility", () => ({ useDocumentEligibility: jest.fn() }));
jest.mock("@/presentation/shared/components/templates/tripDetailsTemplate/utils", () => ({
  getTripDetailsPermissions: jest.fn(() => ({
    canOpenNavigation: true,
    canShowCheckInQrCode: true,
    canStartTrip: true,
  })),
  isTripWaitingReturn: jest.fn(() => false),
}));
jest.mock("@/presentation/driver/components/organisms/driverHomeExperience", () => {
  const { Pressable, Text, View } = require("react-native");
  return {
    DriverHomeExperience: (props: {
      onOpenDetails: () => void;
      onOpenNavigation: () => void;
      onOpenQrCode: () => void;
      onOpenTrips: () => void;
      onStartTrip: () => void;
    }) => (
      <View>
        <Pressable onPress={props.onOpenTrips}>
          <Text>trips</Text>
        </Pressable>
        <Pressable onPress={props.onOpenDetails}>
          <Text>details</Text>
        </Pressable>
        <Pressable onPress={props.onOpenNavigation}>
          <Text>map</Text>
        </Pressable>
        <Pressable onPress={props.onOpenQrCode}>
          <Text>qr</Text>
        </Pressable>
        <Pressable onPress={props.onStartTrip}>
          <Text>start</Text>
        </Pressable>
      </View>
    ),
    DriverHomeHeader: ({ onOpenNotifications }: { onOpenNotifications: () => void }) => (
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

import type { UserEntity } from "@/core/entity/userEntity";
import { useDocumentEligibility } from "@/hooks/useDocumentEligibility";
import { useDriverTrips } from "@/hooks/useDriverTrips";
import { useHome } from "@/hooks/useHome";
import DriverHomeScreen from "@/presentation/driver/screens/DriverHomeScreen";

const mockUseDocumentEligibility = jest.mocked(useDocumentEligibility);
const mockUseDriverTrips = jest.mocked(useDriverTrips);
const mockUseHome = jest.mocked(useHome);
const user = {
  id: "driver-1",
  name: "João",
  email: "joao@test.com",
  role: "DRIVER",
  prefecture: { name: "Prefeitura" },
} as UserEntity;
const trip = { id: "trip-1", bus: { driver: { id: "driver-1" } } } as TripEntity;

function setState(overrides: Record<string, unknown> = {}) {
  mockUseDocumentEligibility.mockReturnValue({ isEligible: true } as ReturnType<
    typeof useDocumentEligibility
  >);
  mockUseHome.mockReturnValue({
    currentTrip: null,
    error: null,
    expectedRole: "DRIVER",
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
    initTrip: mockInitTrip,
    initTripError: null,
    initTripReturn: mockInitTripReturn,
    isLoading: false,
    loadTripStudents: mockLoadTripStudents,
    students: [],
  } as unknown as ReturnType<typeof useDriverTrips>);
}

describe("DriverHomeScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setState();
  });

  it("exibe loading, redireciona perfil incompatível e permite tentar novamente", async () => {
    setState({ hasLoaded: false, isLoading: true });
    const loading = await render(<DriverHomeScreen />);
    expect(loading.getByText("Carregando sua Home...")).toBeTruthy();

    setState({ user: { ...user, role: "STUDENT" } });
    const redirected = await render(<DriverHomeScreen />);
    expect(redirected.toJSON()).toBeNull();

    setState({ user: null, error: "Falha ao carregar" });
    const error = await render(<DriverHomeScreen />);
    await fireEvent.press(error.getByText("Tentar novamente"));
    expect(mockReload).toHaveBeenCalled();
  });

  it("abre ações do motorista, carrega alunos e inicia a viagem", async () => {
    setState({ currentTrip: trip });
    mockInitTrip.mockResolvedValueOnce(trip);
    const view = await render(<DriverHomeScreen />);
    await waitFor(() =>
      expect(mockLoadTripStudents).toHaveBeenCalledWith("trip-1", { silent: true }),
    );

    await fireEvent.press(view.getByText("trips"));
    await fireEvent.press(view.getByText("details"));
    await fireEvent.press(view.getByText("map"));
    await fireEvent.press(view.getByText("qr"));
    await fireEvent.press(view.getByText("start"));
    await fireEvent.press(view.getByText("notifications"));
    await fireEvent.press(view.getByText("all notifications"));

    expect(mockInitTrip).toHaveBeenCalledWith("trip-1");
    await waitFor(() => expect(mockReload).toHaveBeenCalled());
    expect(mockPush).toHaveBeenCalled();
  });

  it("mostra erro da viagem e executa refresh com a viagem atual", async () => {
    setState({ currentTrip: trip, error: "Viagem indisponível" });
    const view = await render(<DriverHomeScreen />);
    await fireEvent.press(view.getByText("Tentar novamente"));
    expect(mockReload).toHaveBeenCalled();
    expect(mockLoadTripStudents).toHaveBeenCalledWith("trip-1", { silent: true });
  });
});
