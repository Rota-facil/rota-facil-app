import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render } from "@testing-library/react-native";

jest.mock("@expo/vector-icons", () => ({ MaterialIcons: () => null }));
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

import { TripsStateView } from "@/presentation/shared/components/molecules/tripsStateView";

describe("TripsStateView", () => {
  it("renderiza loading e vazio sem ação", async () => {
    const loading = await render(
      <TripsStateView description="Buscando" title="Carregando" variant="loading" />,
    );
    expect(loading.getByText("Carregando")).toBeTruthy();
    const empty = await render(
      <TripsStateView description="Nenhuma" title="Vazio" variant="empty" />,
    );
    expect(empty.getByText("Nenhuma")).toBeTruthy();
  });

  it("renderiza erro e executa a ação", async () => {
    const onActionPress = jest.fn();
    const view = await render(
      <TripsStateView
        actionLabel="Tentar novamente"
        description="Falha"
        onActionPress={onActionPress}
        title="Erro"
        variant="error"
      />,
    );
    expect(view.getByText("Erro")).toBeTruthy();
    await fireEvent.press(view.getByText("Tentar novamente"));
    expect(onActionPress).toHaveBeenCalledTimes(1);
  });
});
