import { describe, expect, it, jest } from "@jest/globals";
import { render } from "@testing-library/react-native";

jest.mock("expo-status-bar", () => ({
  StatusBar: () => null,
}));

jest.mock("expo-linear-gradient", () => {
  const { View } = require("react-native");
  return { LinearGradient: View };
});

jest.mock("react-native-svg", () => {
  const { View } = require("react-native");
  return {
    Circle: View,
    default: View,
    __esModule: true,
    Rect: View,
  };
});

import AppLoadingScreen from "@/presentation/shared/screens/AppLoadingScreen";

describe("AppLoadingScreen", () => {
  it("exibe a identidade do Rota Fácil e o estado de carregamento", async () => {
    const { getByLabelText, getByText } = await render(<AppLoadingScreen />);

    expect(getByLabelText("Carregando o Rota Fácil")).toBeTruthy();
    expect(getByLabelText("Carregando dados da sessão")).toBeTruthy();
    expect(getByText("Rota Fácil")).toBeTruthy();
    expect(getByText("Carregando seus dados...")).toBeTruthy();
  });
});
