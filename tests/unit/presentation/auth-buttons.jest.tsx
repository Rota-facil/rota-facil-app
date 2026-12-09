import { describe, expect, it, jest } from "@jest/globals";
import { render } from "@testing-library/react-native";

jest.mock("@expo/vector-icons", () => ({
  MaterialIcons: () => null,
}));

jest.mock("expo-linear-gradient", () => {
  const { View } = require("react-native");

  return { LinearGradient: View };
});

import { GoogleButton } from "@/presentation/shared/components/atoms/googleButton";
import { SystemButton } from "@/presentation/shared/components/atoms/systemButton";

describe("botões de autenticação", () => {
  it("mantém o conteúdo montado ao alternar o loading do botão principal", async () => {
    const { getByText, rerender } = await render(
      <SystemButton hideIcon loading={false} onPress={jest.fn()} title="Entrar" />,
    );

    expect(getByText("Entrar")).toBeTruthy();

    rerender(<SystemButton hideIcon loading onPress={jest.fn()} title="Entrar" />);

    expect(getByText("Entrar")).toBeTruthy();
  });

  it("mantém o conteúdo montado ao alternar o loading do botão Google", async () => {
    const { getByText, rerender } = await render(
      <GoogleButton loading={false} onPress={jest.fn()} title="Continuar com Google" />,
    );

    expect(getByText("Continuar com Google")).toBeTruthy();

    rerender(<GoogleButton loading onPress={jest.fn()} title="Continuar com Google" />);

    expect(getByText("Continuar com Google")).toBeTruthy();
  });
});
