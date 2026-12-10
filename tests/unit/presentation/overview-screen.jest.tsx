import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render } from "@testing-library/react-native";

const mockReplace = jest.fn();
jest.mock("expo-linear-gradient", () => ({
  LinearGradient: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("expo-router", () => ({ useRouter: () => ({ replace: mockReplace }) }));
jest.mock("@/presentation/shared/components/atoms/overviewCard", () => ({
  OnboardingCard: ({ title }: { title: string }) => {
    const { Text } = require("react-native");
    return <Text>{title}</Text>;
  },
}));
jest.mock("@/presentation/shared/components/atoms/paginationDots", () => ({
  PaginationDots: () => null,
}));
jest.mock("@/presentation/shared/components/atoms/systemButton", () => ({
  SystemButton: ({ onPress, title }: { onPress: () => void; title: string }) => {
    const { Pressable, Text } = require("react-native");
    return (
      <Pressable onPress={onPress}>
        <Text>{title}</Text>
      </Pressable>
    );
  },
}));
jest.mock("@/presentation/shared/components/molecules/overviewHeader", () => ({
  OnboardingHeader: ({ onSkip, showSkip }: { onSkip: () => void; showSkip: boolean }) => {
    const { Pressable, Text } = require("react-native");
    return showSkip ? (
      <Pressable onPress={onSkip}>
        <Text>pular</Text>
      </Pressable>
    ) : null;
  },
}));

import OverviewScreen from "@/presentation/shared/screens/OverviewScreen";

describe("OverviewScreen", () => {
  it("avança os slides, alterna o tipo de ícone e finaliza no login", async () => {
    const view = await render(<OverviewScreen />);
    expect(view.getByText("Acompanhe em tempo real")).toBeTruthy();
    await fireEvent.press(view.getByText("Continuar"));
    expect(view.getByText("Check-in via QR Code")).toBeTruthy();
    await fireEvent.press(view.getByText("pular"));
    expect(mockReplace).toHaveBeenCalledWith("/(auth)/login");
  });

  it("permite concluir o último slide", async () => {
    const view = await render(<OverviewScreen />);
    await fireEvent.press(view.getByText("Continuar"));
    await fireEvent.press(view.getByText("Continuar"));
    await fireEvent.press(view.getByText("Começar"));
    expect(mockReplace).toHaveBeenCalledWith("/(auth)/login");
  });
});
