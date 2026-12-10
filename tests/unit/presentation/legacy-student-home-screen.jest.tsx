import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render } from "@testing-library/react-native";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("@/presentation/shared/components/molecules/actionCard", () => ({
  ActionCard: ({ onPress, title }: { onPress: () => void; title: string }) => {
    const { Pressable, Text } = require("react-native");
    return (
      <Pressable onPress={onPress}>
        <Text>{title}</Text>
      </Pressable>
    );
  },
}));
jest.mock("@/presentation/shared/components/molecules/currentTripCard", () => ({
  CurrentTripCard: () => null,
}));
jest.mock("@/presentation/shared/components/molecules/greetingCard", () => ({
  GreetingCard: ({ userName }: { userName: string }) => {
    const { Text } = require("react-native");
    return <Text>{userName}</Text>;
  },
}));
jest.mock("@/presentation/shared/components/molecules/notificationCard", () => ({
  NotificationCard: ({ title }: { title: string }) => {
    const { Text } = require("react-native");
    return <Text>{title}</Text>;
  },
}));
jest.mock("@/presentation/shared/components/molecules/statusAlertCard", () => ({
  StatusAlertCard: () => null,
}));

import StudentHomeScreen from "@/presentation/shared/screens/StudentHomeScreen";

describe("StudentHomeScreen legada", () => {
  it("renderiza a experiência e encaminha a ação de check-in", async () => {
    const view = await render(<StudentHomeScreen />);
    expect(view.getByText("Ana")).toBeTruthy();
    await fireEvent.press(view.getByText("Check-in"));
    expect(mockPush).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: "/(private)/qr-code/scan" }),
    );
  });
});
