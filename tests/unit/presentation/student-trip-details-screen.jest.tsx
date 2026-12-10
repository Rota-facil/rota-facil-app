import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, waitFor } from "@testing-library/react-native";

const mockLoadTrip = jest.fn<() => Promise<TripEntity | null>>().mockResolvedValue(null);
const mockLoadTripStudents = jest
  .fn<() => Promise<SimpleTripUserEntity[] | null>>()
  .mockResolvedValue([]);
const mockLoadUser = jest.fn<() => Promise<UserEntity | null>>().mockResolvedValue(null);
const mockLoadMyTrips = jest.fn<() => Promise<TripEntity[] | null>>().mockResolvedValue([]);
const mockJoinTrip = jest.fn<() => Promise<TripEntity | null>>().mockResolvedValue(null);
const mockExitTrip = jest.fn<() => Promise<boolean>>().mockResolvedValue(true);
const mockEvaluateDriver = jest
  .fn<() => Promise<unknown>>()
  .mockResolvedValue({ id: "evaluation-1" });

jest.mock("@expo/vector-icons", () => ({ MaterialIcons: () => null }));
jest.mock("expo-router", () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useFocusEffect: (callback: () => void) => {
    const { useEffect } = require("react");
    useEffect(callback, []);
  },
}));
jest.mock("@/hooks/useDocumentEligibility", () => ({
  useDocumentEligibility: () => ({ isEligible: true }),
}));
jest.mock("@/hooks/useTrips", () => ({
  useTrips: jest.fn(),
}));
jest.mock("@/hooks/useDriverTrips", () => ({
  useDriverTrips: jest.fn(),
}));
jest.mock("@/hooks/useUser", () => ({
  useUser: jest.fn(),
}));
jest.mock("@/presentation/shared/components/templates/tripDetailsTemplate/utils", () => ({
  getTripDetailsPermissions: jest.fn(() => ({
    canCheckIn: true,
    canJoinTrip: true,
    canLeaveTrip: true,
    canRateDriver: true,
  })),
}));
jest.mock("@/presentation/shared/hooks/useKeyboardVisible", () => ({ useKeyboardHeight: () => 0 }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));
jest.mock("@/presentation/shared/components/atoms/systemButton", () => {
  const { Pressable, Text } = require("react-native");
  return {
    SystemButton: ({ onPress, title }: { onPress: () => void; title: string }) => (
      <Pressable onPress={onPress}>
        <Text>{title}</Text>
      </Pressable>
    ),
  };
});
jest.mock("@/presentation/shared/components/templates/tripDetailsTemplate", () => {
  const { Pressable, Text, View } = require("react-native");
  return {
    TripDetailsTemplate: (props: {
      onBack: () => void;
      onRefresh: () => void;
      onRetry: () => void;
      roleActions?: React.ReactNode;
    }) => (
      <View>
        <Pressable onPress={props.onBack}>
          <Text>back</Text>
        </Pressable>
        <Pressable onPress={props.onRefresh}>
          <Text>refresh</Text>
        </Pressable>
        <Pressable onPress={props.onRetry}>
          <Text>retry</Text>
        </Pressable>
        {props.roleActions}
      </View>
    ),
  };
});

import { router } from "expo-router";
import type { SimpleTripUserEntity, TripEntity } from "@/core/entity/tripEntity";
import type { UserEntity } from "@/core/entity/userEntity";
import { useDriverTrips } from "@/hooks/useDriverTrips";
import { useTrips } from "@/hooks/useTrips";
import { useUser } from "@/hooks/useUser";
import StudentTripDetailsScreen from "@/presentation/student/screens/StudentTripDetailsScreen";

const mockRouter = jest.mocked(router);
const mockUseTrips = jest.mocked(useTrips);
const mockUseDriverTrips = jest.mocked(useDriverTrips);
const mockUseUser = jest.mocked(useUser);

const trip = {
  bus: { driver: { id: "driver-1", name: "Motorista" } },
  id: "trip-1",
  route: {
    boardPoints: [{ id: "point-1", name: "Praça Central" }],
    institutions: [{ id: "school-1", name: "Escola Municipal" }],
  },
  tripStatus: [{ progress: "NOT_STARTED" }],
} as unknown as TripEntity;

describe("StudentTripDetailsScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLoadTrip.mockResolvedValue(trip);
    mockLoadTripStudents.mockResolvedValue([]);
    mockLoadUser.mockResolvedValue(null);
    mockLoadMyTrips.mockResolvedValue([]);
    mockUseTrips.mockReturnValue({
      error: null,
      evaluateDriver: mockEvaluateDriver,
      evaluateDriverError: null,
      exitTrip: mockExitTrip,
      isLoading: false,
      joinTrip: mockJoinTrip,
      loadMyTrips: mockLoadMyTrips,
      loadTrip: mockLoadTrip,
      trip,
    } as unknown as ReturnType<typeof useTrips>);
    mockUseDriverTrips.mockReturnValue({
      isLoading: false,
      loadTripStudents: mockLoadTripStudents,
      students: [],
    } as unknown as ReturnType<typeof useDriverTrips>);
    mockUseUser.mockReturnValue({
      isLoading: false,
      loadUser: mockLoadUser,
      user: null,
    } as unknown as ReturnType<typeof useUser>);
  });

  it("carrega detalhes, permite voltar, atualizar e repetir", async () => {
    const view = await render(<StudentTripDetailsScreen tripId="trip-1" />);
    await waitFor(() => expect(mockLoadTrip).toHaveBeenCalledWith("trip-1"));
    await fireEvent.press(view.getByText("back"));
    await fireEvent.press(view.getByText("refresh"));
    await fireEvent.press(view.getByText("retry"));
    expect(mockRouter.back).toHaveBeenCalled();
    expect(mockLoadTrip).toHaveBeenCalled();
  });

  it("executa entrada, check-in e cancelamento da participação", async () => {
    const user = {
      email: "ana@test.com",
      id: "user-1",
      name: "Ana",
      role: "STUDENT",
      score: 4,
    } as UserEntity;
    mockLoadMyTrips.mockResolvedValueOnce([]).mockResolvedValue([trip]);
    mockUseUser.mockReturnValue({
      isLoading: false,
      loadUser: mockLoadUser,
      user,
    } as unknown as ReturnType<typeof useUser>);
    mockUseTrips.mockReturnValue({
      error: null,
      evaluateDriver: mockEvaluateDriver,
      evaluateDriverError: null,
      exitTrip: mockExitTrip,
      isLoading: false,
      joinTrip: mockJoinTrip.mockResolvedValueOnce(trip),
      loadMyTrips: mockLoadMyTrips,
      loadTrip: mockLoadTrip,
      trip,
    } as unknown as ReturnType<typeof useTrips>);

    const view = await render(<StudentTripDetailsScreen tripId="trip-1" />);
    await waitFor(() => expect(view.getByText("Entrar na viagem")).toBeTruthy());
    await fireEvent.press(view.getByText("Entrar na viagem"));
    await fireEvent.press(view.getByText("Selecione o ponto"));
    await fireEvent.press(view.getByText("Praça Central"));
    await fireEvent.press(view.getByText("Selecione a instituição"));
    await fireEvent.press(view.getByText("Escola Municipal"));
    await fireEvent.press(view.getByText("Finalizar entrada"));
    await waitFor(() => expect(mockJoinTrip).toHaveBeenCalled());
    await fireEvent.press(view.getByText("Fazer check-in"));
    await fireEvent.press(view.getByText("Cancelar participação"));
    await waitFor(() => expect(mockExitTrip).toHaveBeenCalledWith("trip-1"));
    expect(mockRouter.push).toHaveBeenCalled();
  });

  it("abre o modal e envia avaliação do motorista após selecionar a nota", async () => {
    const user = {
      email: "ana@test.com",
      id: "user-1",
      name: "Ana",
      role: "STUDENT",
      score: 4,
    } as UserEntity;
    mockLoadMyTrips.mockResolvedValue([trip]);
    mockUseUser.mockReturnValue({
      isLoading: false,
      loadUser: mockLoadUser,
      user,
    } as unknown as ReturnType<typeof useUser>);

    const view = await render(<StudentTripDetailsScreen tripId="trip-1" />);
    await waitFor(() => expect(view.getByText("Avaliar motorista")).toBeTruthy());
    await fireEvent.press(view.getByText("Avaliar motorista"));
    await fireEvent.press(view.getByText("Enviar avaliação"));
    expect(view.getByText("Selecione uma nota")).toBeTruthy();
    await fireEvent.press(view.getByLabelText("Selecionar nota 4"));
    await fireEvent.press(view.getByText("Enviar avaliação"));
    await waitFor(() =>
      expect(mockEvaluateDriver).toHaveBeenCalledWith("driver-1", { feedback: "", note: 4 }),
    );
  });
});
