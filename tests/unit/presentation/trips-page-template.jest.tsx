import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render } from "@testing-library/react-native";

jest.mock("@/presentation/shared/components/molecules/tripCard", () => ({
  TripCard: ({ onPress, trip }: { onPress: () => void; trip: { name: string } }) => {
    const { Pressable, Text } = require("react-native");
    return (
      <Pressable onPress={onPress}>
        <Text>{trip.name}</Text>
      </Pressable>
    );
  },
}));
jest.mock("@/presentation/shared/components/molecules/tripsStateView", () => ({
  TripsStateView: ({
    description,
    onActionPress,
    title,
  }: {
    description: string;
    onActionPress?: () => void;
    title: string;
  }) => {
    const { Pressable, Text } = require("react-native");
    return (
      <Pressable onPress={onActionPress}>
        <Text>{title}</Text>
        <Text>{description}</Text>
      </Pressable>
    );
  },
}));
jest.mock("@/presentation/shared/components/organisms/tripsPageTemplate/tripsHeaderCard", () => ({
  __esModule: true,
  default: ({ title }: { title: string }) => {
    const { Text } = require("react-native");
    return <Text>{title}</Text>;
  },
}));

import type { TripEntity } from "@/core/entity/tripEntity";
import { TripsPageTemplate } from "@/presentation/shared/components/organisms/tripsPageTemplate";

const trip = { id: "trip-1", name: "Rota Centro" } as TripEntity;

const renderPage = async (
  overrides: Partial<React.ComponentProps<typeof TripsPageTemplate>> = {},
) =>
  render(
    <TripsPageTemplate
      context="student"
      emptyDescription="Nenhuma viagem hoje"
      emptyTitle="Nenhuma viagem disponível"
      error={null}
      hasReachedEnd={false}
      isInitialLoading={false}
      isLoadingMore={false}
      isRefreshing={false}
      onLoadMore={jest.fn()}
      onRefresh={jest.fn()}
      onRetry={jest.fn()}
      onTripPress={jest.fn()}
      trips={[]}
      {...overrides}
    />,
  );

describe("TripsPageTemplate", () => {
  it("renderiza carregamento, erro e estado vazio", async () => {
    const loading = await renderPage({ isInitialLoading: true });
    expect(loading.getByText("Buscando viagens")).toBeTruthy();

    const onRetry = jest.fn();
    const error = await renderPage({ error: "Falha ao buscar", onRetry });
    expect(error.getByText("Falha ao buscar")).toBeTruthy();
    await fireEvent.press(error.getByText("Não foi possível carregar"));
    expect(onRetry).toHaveBeenCalledTimes(1);

    const empty = await renderPage();
    expect(empty.getByText("Nenhuma viagem disponível")).toBeTruthy();
  });

  it("renderiza operação, viagem, footer e dispara as ações de lista", async () => {
    const onLoadMore = jest.fn();
    const onRefresh = jest.fn();
    const onTripPress = jest.fn();
    const view = await renderPage({
      context: "driver",
      hasReachedEnd: true,
      isLoadingMore: true,
      onLoadMore,
      onRefresh,
      onTripPress,
      trips: [trip],
    });

    expect(view.getByText("Suas operações")).toBeTruthy();
    expect(view.getByText("Rota Centro")).toBeTruthy();
    expect(view.getByText("Buscando mais viagens")).toBeTruthy();
    await fireEvent.press(view.getByText("Rota Centro"));
    expect(onTripPress).toHaveBeenCalledWith("trip-1");
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("indica o fim da paginação quando não está carregando mais", async () => {
    const view = await renderPage({ hasReachedEnd: true, trips: [trip] });
    expect(view.getByText("Todas as viagens de hoje foram carregadas.")).toBeTruthy();
  });
});
