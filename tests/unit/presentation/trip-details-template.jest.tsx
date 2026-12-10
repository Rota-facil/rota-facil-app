import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render } from "@testing-library/react-native";

jest.mock("@expo/vector-icons", () => ({
  MaterialIcons: () => null,
}));

jest.mock("react-native-svg", () => {
  const { View } = require("react-native");
  return { Path: View, default: View, __esModule: true };
});

jest.mock("@/presentation/shared/components/atoms/systemButton", () => {
  const { Pressable, Text } = require("react-native");
  return {
    SystemButton: ({ onPress, title }: { onPress: () => void; title: string }) => (
      <Pressable accessibilityRole="button" onPress={onPress}>
        <Text>{title}</Text>
      </Pressable>
    ),
  };
});

import type { SimpleTripUserEntity, TripEntity, TripProgress } from "@/core/entity/tripEntity";
import { TripDetailsTemplate } from "@/presentation/shared/components/templates/tripDetailsTemplate";

const trip: TripEntity = {
  actualStatus: "Em andamento",
  bus: {
    capacity: 40,
    driver: { email: "driver@test.com", id: "driver-1", name: "Motorista" },
    id: "bus-1",
    plate: "ABC-1234",
    prefectureId: "prefecture-1",
  },
  createdAt: "2026-12-09T08:00:00Z",
  id: "trip-1",
  latitude: -3.73,
  longitude: -38.52,
  name: "Rota Centro",
  reasonOfCancellation: null,
  route: {
    boardPoints: [{ id: "point-1", latitude: 1, longitude: 1, name: "Praça Central" }],
    going: "07:30",
    goingFinish: "08:30",
    id: "route-1",
    institutions: [{ id: "school-1", latitude: 1, longitude: 1, name: "Escola Municipal" }],
    name: "Centro - Escola",
    returnFinish: "17:30",
    returning: "16:30",
    shift: "MORNING",
  },
  students: 3,
  tripStatus: [
    {
      createdAt: "2026-12-09T07:40:00Z",
      delay: "PUNCTUAL",
      description: "Iniciada",
      id: "status-1",
      progress: "STARTED",
    },
  ],
};

const students: SimpleTripUserEntity[] = [
  {
    boardPointName: "Praça Central",
    going: true,
    id: "student-1",
    institutionName: "Escola Municipal",
    presence: "CHECKIN",
    returning: true,
    score: 0,
    user: { email: "ana@test.com", id: "user-1", name: "Ana Souza" },
  },
  {
    boardPointName: "Rua das Flores",
    going: true,
    id: "student-2",
    institutionName: "Escola Municipal",
    presence: "ABSENT",
    returning: false,
    score: 5,
    user: { email: "bruno@test.com", id: "user-2", name: "Bruno Lima" },
  },
];

async function renderTemplate(
  overrides: Partial<React.ComponentProps<typeof TripDetailsTemplate>> = {},
) {
  const props: React.ComponentProps<typeof TripDetailsTemplate> = {
    activeTab: "summary",
    context: "student",
    error: null,
    isLoading: false,
    isRefreshing: false,
    onBack: jest.fn(),
    onRefresh: jest.fn(),
    onRetry: jest.fn(),
    onTabChange: jest.fn(),
    students,
    trip,
    ...overrides,
  };

  return { ...(await render(<TripDetailsTemplate {...props} />)), props };
}

describe("TripDetailsTemplate", () => {
  it("exibe o estado de carregamento quando a viagem ainda não chegou", async () => {
    const { getByText } = await renderTemplate({ isLoading: true, trip: null });

    expect(getByText("Carregando detalhes da viagem...")).toBeTruthy();
  });

  it("exibe erro, permite voltar e tenta novamente", async () => {
    const onBack = jest.fn();
    const onRetry = jest.fn();
    const { getByLabelText, getByText } = await renderTemplate({
      error: "Falha de rede",
      onBack,
      onRetry,
      trip: null,
    });

    expect(getByText("Falha de rede")).toBeTruthy();
    await fireEvent.press(getByLabelText("Voltar"));
    await fireEvent.press(getByText("Tentar novamente"));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("navega entre resumo, alunos e rota no contexto do estudante", async () => {
    const onTabChange = jest.fn();
    const { getAllByText, getByText } = await renderTemplate({ onTabChange });

    expect(getByText("Resumo da viagem")).toBeTruthy();
    await fireEvent.press(getAllByText("Alunos", { exact: true })[0]);
    await fireEvent.press(getByText("Rota", { exact: true }));
    expect(onTabChange).toHaveBeenNthCalledWith(1, "students");
    expect(onTabChange).toHaveBeenNthCalledWith(2, "route");
  });

  it("renderiza rota, estados de presença e ação de avaliação do motorista", async () => {
    const onEvaluateStudent = jest.fn();
    const { getByText } = await renderTemplate({
      activeTab: "students",
      canEvaluateStudents: true,
      context: "driver",
      onEvaluateStudent,
    });

    expect(getByText("Ana Souza")).toBeTruthy();
    expect(getByText("Check-in")).toBeTruthy();
    expect(getByText("Ausente")).toBeTruthy();
    await fireEvent.press(getByText("Avaliar"));
    expect(onEvaluateStudent).toHaveBeenCalledWith(students[0]);
  });

  it("mostra lista vazia e rota sem pontos", async () => {
    const emptyTrip = {
      ...trip,
      route: { ...trip.route, boardPoints: [], institutions: [] },
      tripStatus: [{ ...trip.tripStatus[0], progress: "NOT_STARTED" as TripProgress }],
    };

    const { getByText } = await renderTemplate({
      activeTab: "students",
      students: [],
      trip: emptyTrip,
    });
    expect(getByText("Nenhum aluno listado")).toBeTruthy();
    const routeView = await renderTemplate({ activeTab: "route", students: [], trip: emptyTrip });
    expect(routeView.getByText("Rota indisponível")).toBeTruthy();
  });

  it("renderiza status cancelado/finalizado e a sequência com pontos pendentes e passados", async () => {
    const notStartedTrip = {
      ...trip,
      actualStatus: "Não iniciada",
      tripStatus: [{ ...trip.tripStatus[0], progress: "NOT_STARTED" as TripProgress }],
    };
    const pendingView = await renderTemplate({ activeTab: "route", trip: notStartedTrip });
    expect(pendingView.getAllByText("Pendente", { exact: false }).length).toBeGreaterThan(0);

    const finishedTrip = {
      ...trip,
      actualStatus: "Finalizada",
      tripStatus: [{ ...trip.tripStatus[0], progress: "RETURN_FINISHED" as TripProgress }],
    };
    const finishedView = await renderTemplate({ activeTab: "route", trip: finishedTrip });
    expect(finishedView.getAllByText("Passado", { exact: false }).length).toBeGreaterThan(0);

    const cancelledTrip = {
      ...trip,
      actualStatus: "Cancelada",
      reasonOfCancellation: "Problema operacional",
      tripStatus: [{ ...trip.tripStatus[0], progress: "CANCELLED" as TripProgress }],
    };
    const cancelledView = await renderTemplate({ trip: cancelledTrip });
    expect(cancelledView.getByText("Cancelada")).toBeTruthy();
  });
});
