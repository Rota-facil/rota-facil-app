import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render } from "@testing-library/react-native";

jest.mock("@expo/vector-icons", () => ({ MaterialIcons: () => null }));
jest.mock("expo-linear-gradient", () => {
  const { View } = require("react-native");
  return { LinearGradient: View };
});
jest.mock("expo-router", () => ({ router: { replace: jest.fn() } }));
jest.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    completeGoogleRegistration: jest.fn(),
    isLoading: false,
    messageError: "CPF inválido",
  }),
}));
jest.mock("@/hooks/usePrefecture", () => ({
  usePrefecture: () => ({
    error: "Falha ao carregar prefeituras",
    isLoading: false,
    loadPrefectures: jest.fn(),
    prefectures: [],
  }),
}));
jest.mock("@/presentation/shared/components/atoms/cpfInput", () => ({
  CpfInput: () => {
    const { Text } = require("react-native");
    return <Text>CPF</Text>;
  },
}));
jest.mock("@/presentation/shared/components/atoms/prefectureSelect", () => ({
  PrefectureSelect: () => {
    const { Text } = require("react-native");
    return <Text>Prefeitura</Text>;
  },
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

import GoogleCompleteRegistrationScreen from "@/presentation/shared/screens/GoogleCompleteRegistrationScreen";

describe("GoogleCompleteRegistrationScreen", () => {
  it("orienta quando o token está ausente", async () => {
    const view = await render(<GoogleCompleteRegistrationScreen pendingToken={null} />);
    expect(view.getByText("Link de cadastro inválido")).toBeTruthy();
    expect(view.getByText("Voltar ao login")).toBeTruthy();
  });

  it("renderiza formulário, erro de prefeitura e retry", async () => {
    const view = await render(<GoogleCompleteRegistrationScreen pendingToken="pending-token" />);
    expect(view.getByText("Complete seu cadastro")).toBeTruthy();
    expect(view.getByText("CPF")).toBeTruthy();
    expect(view.getByText("Prefeitura")).toBeTruthy();
    expect(view.getByText("CPF inválido")).toBeTruthy();
    await fireEvent.press(view.getByText("Tentar carregar novamente"));
  });
});
