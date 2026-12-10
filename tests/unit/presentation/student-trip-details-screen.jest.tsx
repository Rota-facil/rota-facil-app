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
  useTrips: () => ({
    error: null,
    evaluateDriver: mockEvaluateDriver,
    evaluateDriverError: null,
    exitTrip: mockExitTrip,
    isLoading: false,
    joinTrip: mockJoinTrip,
    loadMyTrips: mockLoadMyTrips,
    loadTrip: mockLoadTrip,
    trip: null,
  }),
}));
jest.mock("@/hooks/useDriverTrips", () => ({
  useDriverTrips: () => ({
    isLoading: false,
    loadTripStudents: mockLoadTripStudents,
    students: [],
  }),
}));
jest.mock("@/hooks/useUser", () => ({
  useUser: () => ({ isLoading: false, loadUser: mockLoadUser, user: null }),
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
import StudentTripDetailsScreen from "@/presentation/student/screens/StudentTripDetailsScreen";

const mockRouter = jest.mocked(router);

const trip = {
  id: "trip-1",
  route: { boardPoints: [], institutions: [] },
  tripStatus: [{ progress: "NOT_STARTED" }],
} as unknown as TripEntity;

describe("StudentTripDetailsScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLoadTrip.mockResolvedValue(trip);
    mockLoadTripStudents.mockResolvedValue([]);
    mockLoadUser.mockResolvedValue(null);
    mockLoadMyTrips.mockResolvedValue([]);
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
});
