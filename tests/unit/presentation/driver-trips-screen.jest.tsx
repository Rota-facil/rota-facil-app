import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, waitFor } from "@testing-library/react-native";

const mockPush = jest.fn();
const mockLoadMyTrips = jest.fn<() => Promise<TripEntity[] | null>>();

jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("@/hooks/useTrips", () => ({
  useTrips: () => ({ error: null, isLoading: false, loadMyTrips: mockLoadMyTrips }),
}));
jest.mock("@/presentation/shared/components/organisms/tripsPageTemplate", () => {
  const { Pressable, Text, View } = require("react-native");
  return {
    TripsPageTemplate: (props: {
      onRefresh: () => void;
      onRetry: () => void;
      onTripPress: (id: string) => void;
      trips: { id: string; name: string }[];
    }) => (
      <View>
        {props.trips.map((trip) => (
          <Pressable key={trip.id} onPress={() => props.onTripPress(trip.id)}>
            <Text>{trip.name}</Text>
          </Pressable>
        ))}
        <Pressable onPress={props.onRefresh}>
          <Text>refresh</Text>
        </Pressable>
        <Pressable onPress={props.onRetry}>
          <Text>retry</Text>
        </Pressable>
      </View>
    ),
  };
});

import type { TripEntity } from "@/core/entity/tripEntity";
import DriverTripsScreen from "@/presentation/driver/screens/DriverTripsScreen";

const trip = { id: "trip-1", name: "Rota Motorista" } as TripEntity;

describe("DriverTripsScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLoadMyTrips.mockResolvedValue([trip]);
  });

  it("carrega viagens atribuídas, navega e atualiza", async () => {
    const view = await render(<DriverTripsScreen />);
    await waitFor(() => expect(mockLoadMyTrips).toHaveBeenCalledTimes(1));
    await fireEvent.press(view.getByText("Rota Motorista"));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: "/(private)/driver/trips/[tripId]",
      params: { tripId: "trip-1" },
    });
    await act(async () => {
      await fireEvent.press(view.getByText("refresh"));
    });
    expect(mockLoadMyTrips).toHaveBeenCalledTimes(2);
  });

  it("permite retry após uma resposta vazia", async () => {
    mockLoadMyTrips.mockResolvedValueOnce(null).mockResolvedValueOnce([trip]);
    const view = await render(<DriverTripsScreen />);
    await waitFor(() => expect(mockLoadMyTrips).toHaveBeenCalledTimes(1));
    await act(async () => {
      await fireEvent.press(view.getByText("retry"));
    });
    expect(mockLoadMyTrips).toHaveBeenCalledTimes(2);
    expect(view.getByText("Rota Motorista")).toBeTruthy();
  });
});
