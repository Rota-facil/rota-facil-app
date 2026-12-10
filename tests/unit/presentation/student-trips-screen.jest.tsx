import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, waitFor } from "@testing-library/react-native";

const mockPush = jest.fn();
const mockLoadTrips =
  jest.fn<
    (params?: {
      page?: number;
      size?: number;
    }) => Promise<{ content: TripEntity[]; page: typeof page } | null>
  >();
const mockLoadMyTrips = jest.fn<() => Promise<TripEntity[] | null>>();

jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("@/hooks/useTrips", () => ({
  useTrips: () => ({
    error: null,
    isLoading: false,
    loadMyTrips: mockLoadMyTrips,
    loadTrips: mockLoadTrips,
  }),
}));
jest.mock("@/presentation/shared/components/organisms/tripsPageTemplate", () => {
  const { Pressable, Text, View } = require("react-native");
  return {
    TripsPageTemplate: (props: {
      children: React.ReactNode;
      onLoadMore: () => void;
      onRetry: () => void;
      onTripPress: (id: string) => void;
      trips: { id: string; name: string }[];
    }) => (
      <View>
        {props.children}
        {props.trips.map((trip) => (
          <Pressable key={trip.id} onPress={() => props.onTripPress(trip.id)}>
            <Text>{trip.name}</Text>
          </Pressable>
        ))}
        <Pressable onPress={props.onRetry}>
          <Text>retry</Text>
        </Pressable>
        <Pressable onPress={props.onLoadMore}>
          <Text>more</Text>
        </Pressable>
      </View>
    ),
  };
});

import type { TripEntity } from "@/core/entity/tripEntity";
import StudentTripsScreen from "@/presentation/student/screens/StudentTripsScreen";

const trip = { id: "trip-1", name: "Rota Centro" } as TripEntity;
const page = { number: 0, size: 10, totalElements: 1, totalPages: 2 };

describe("StudentTripsScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLoadTrips.mockResolvedValue({ content: [trip], page });
    mockLoadMyTrips.mockResolvedValue([trip]);
  });

  it("carrega todas as viagens, abre detalhes e busca próxima página", async () => {
    const view = await render(<StudentTripsScreen />);
    await waitFor(() => expect(mockLoadTrips).toHaveBeenCalledWith({ page: 0, size: 10 }));
    expect(view.getByText("Rota Centro")).toBeTruthy();
    await fireEvent.press(view.getByText("Rota Centro"));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: "/(private)/students/trips/[tripId]",
      params: { tripId: "trip-1" },
    });
    await act(async () => {
      await fireEvent.press(view.getByText("more"));
    });
    expect(mockLoadTrips).toHaveBeenCalledWith({ page: 1, size: 10 });
  });

  it("troca para minhas viagens e permite retry", async () => {
    const view = await render(<StudentTripsScreen />);
    await waitFor(() => expect(mockLoadTrips).toHaveBeenCalled());
    await fireEvent.press(view.getByText("Minhas"));
    await waitFor(() => expect(mockLoadMyTrips).toHaveBeenCalled());
    await act(async () => {
      await fireEvent.press(view.getByText("retry"));
    });
    expect(mockLoadMyTrips).toHaveBeenCalledTimes(2);
  });
});
