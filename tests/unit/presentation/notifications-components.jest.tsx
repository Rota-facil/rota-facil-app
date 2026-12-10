import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render } from "@testing-library/react-native";

jest.mock("@expo/vector-icons", () => ({ MaterialIcons: () => null }));
jest.mock("@/hooks/useNotifications", () => ({ useNotifications: jest.fn() }));

import type { NotificationEntity } from "@/core/entity/notificationEntity";
import { useNotifications } from "@/hooks/useNotifications";
import { DriverNotifications } from "@/presentation/driver/components/organisms/driverNotifications";
import { StudentNotifications } from "@/presentation/student/components/organisms/studentNotifications";

const mockedUseNotifications = jest.mocked(useNotifications);
const now = new Date("2026-12-09T12:00:00Z").getTime();
type LoadNotifications = ReturnType<typeof useNotifications>["loadNotifications"];

const notification = (overrides: Partial<NotificationEntity> = {}): NotificationEntity => ({
  createdAt: new Date(now - 5 * 60 * 1000).toISOString(),
  id: "notification-1",
  message: "O ônibus iniciou a viagem.",
  notificationType: "TRIP_STARTED",
  priority: "HIGH",
  read: false,
  recipientId: "user-1",
  recipientType: "STUDENT",
  targetId: "trip-1",
  targetType: "TRIP",
  title: "Viagem iniciada",
  ...overrides,
});

function setNotifications(values: Partial<ReturnType<typeof useNotifications>> = {}) {
  mockedUseNotifications.mockReturnValue({
    error: null,
    clearNotifications: jest.fn(),
    isLoading: false,
    loadNotifications: jest.fn<LoadNotifications>().mockResolvedValue(null),
    notifications: [],
    notificationsPage: null,
    ...values,
  });
}

describe("StudentNotifications", () => {
  beforeEach(() => {
    jest.spyOn(Date, "now").mockReturnValue(now);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("exibe carregamento, vazio e erro com tentativa de recarga", async () => {
    const loadNotifications = jest.fn<LoadNotifications>().mockResolvedValue(null);
    setNotifications({ isLoading: true, loadNotifications });
    const loadingView = await render(<StudentNotifications />);
    expect(loadingView.getByText("Carregando avisos...")).toBeTruthy();

    setNotifications({ error: "Servidor indisponível", loadNotifications });
    const errorView = await render(<StudentNotifications />);
    expect(errorView.getByText("Servidor indisponível")).toBeTruthy();
    await fireEvent.press(errorView.getByText("Tentar novamente"));
    expect(loadNotifications).toHaveBeenCalled();

    setNotifications();
    const emptyView = await render(<StudentNotifications />);
    expect(emptyView.getByText("Nenhum aviso por aqui")).toBeTruthy();
  });

  it("separa avisos recentes e anteriores e mostra o tempo relativo", async () => {
    setNotifications({
      notifications: [
        notification(),
        notification({
          createdAt: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(),
          id: "notification-2",
          message: "A viagem foi finalizada.",
          notificationType: "TRIP_FINISHED",
          title: "Viagem finalizada",
        }),
      ],
    });

    const view = await render(<StudentNotifications />);
    expect(view.getByText("HOJE")).toBeTruthy();
    expect(view.getByText("ANTERIORES")).toBeTruthy();
    expect(view.getByText("5 min")).toBeTruthy();
    expect(view.getByText("2 dias")).toBeTruthy();
    expect(view.getByText("2 avisos")).toBeTruthy();
  });
});

describe("DriverNotifications", () => {
  beforeEach(() => {
    jest.spyOn(Date, "now").mockReturnValue(now);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("exibe carregamento, vazio e erro com retry", async () => {
    const loadNotifications = jest.fn<LoadNotifications>().mockResolvedValue(null);
    setNotifications({ isLoading: true, loadNotifications });
    const loadingView = await render(<DriverNotifications />);
    expect(loadingView.getByText("Carregando notificações...")).toBeTruthy();

    setNotifications({ error: "Falha no servidor", loadNotifications });
    const errorView = await render(<DriverNotifications />);
    await fireEvent.press(errorView.getByText("Tentar novamente"));
    expect(loadNotifications).toHaveBeenCalled();

    setNotifications();
    const emptyView = await render(<DriverNotifications />);
    expect(emptyView.getByText("Nenhuma notificação por aqui")).toBeTruthy();
  });

  it("renderiza notificações recentes e anteriores com seus títulos", async () => {
    setNotifications({
      notifications: [
        notification(),
        notification({
          createdAt: new Date(now - 60 * 60 * 1000).toISOString(),
          id: "notification-2",
          notificationType: "STUDENT_JOINED_TRIP",
          title: "Aluno entrou na viagem",
        }),
      ],
    });

    const view = await render(<DriverNotifications />);
    expect(view.getByText("RECENTES")).toBeTruthy();
    expect(view.getByText("Viagem iniciada")).toBeTruthy();
    expect(view.getByText("Aluno entrou na viagem")).toBeTruthy();
    expect(view.getByText("1 h")).toBeTruthy();
  });
});
