import { describe, expect, it, jest } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";
import type {
  NotificationEntity,
  NotificationPageResultEntity,
} from "@/core/entity/notificationEntity";
import { NotificationService } from "@/core/service/notificationService";
import { HttpServerError } from "@/errors/errors";
import { handleError } from "@/errors/handleError";
import { useNotifications } from "@/hooks/useNotifications";

jest.mock("@/core/service/notificationService", () => ({
  NotificationService: {
    getMyNotifications: jest.fn(),
  },
}));

jest.mock("@/errors/handleError", () => ({
  handleError: jest.fn(),
}));

const mockedGetMyNotifications = jest.mocked(NotificationService.getMyNotifications);
const mockedHandleError = jest.mocked(handleError);

const notification: NotificationEntity = {
  id: "notification-1",
  recipientId: "user-1",
  recipientType: "STUDENT",
  notificationType: "TRIP_STARTED",
  title: "Viagem iniciada",
  message: "Sua viagem foi iniciada.",
  targetType: "TRIP",
  targetId: "trip-1",
  priority: "HIGH",
  read: false,
  createdAt: "2026-12-08T10:00:00Z",
};

const page: NotificationPageResultEntity = {
  content: [notification],
  page: {
    size: 3,
    number: 0,
    totalElements: 1,
    totalPages: 1,
  },
};

describe("useNotifications", () => {
  it("carrega notificações e preserva os metadados da página", async () => {
    mockedGetMyNotifications.mockResolvedValue(page);
    const { result } = await renderHook(() => useNotifications());

    expect(result.current.isLoading).toBe(false);

    await act(async () => {
      await result.current.loadNotifications({ page: 0, size: 3 });
    });

    expect(mockedGetMyNotifications).toHaveBeenCalledWith({ page: 0, size: 3 });
    expect(result.current.notifications).toEqual([notification]);
    expect(result.current.notificationsPage).toEqual(page.page);
    expect(result.current.error).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });

  it("limpa o erro antes de iniciar uma nova consulta", async () => {
    const error = new HttpServerError("Falha ao carregar notificações", 503);
    mockedGetMyNotifications.mockRejectedValueOnce(error).mockResolvedValueOnce(page);
    const { result } = await renderHook(() => useNotifications());

    await act(async () => {
      await result.current.loadNotifications();
    });
    expect(result.current.error).toBe("Falha ao carregar notificações");

    let request: Promise<NotificationPageResultEntity | null> | undefined;
    await act(async () => {
      request = result.current.loadNotifications();
    });

    expect(result.current.error).toBeNull();

    await act(async () => {
      await request;
    });
    expect(result.current.error).toBeNull();
  });

  it("mantém loading enquanto a consulta está pendente", async () => {
    let resolveRequest: ((value: NotificationPageResultEntity) => void) | undefined;
    mockedGetMyNotifications.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }),
    );
    const { result } = await renderHook(() => useNotifications());

    let request: Promise<NotificationPageResultEntity | null> | undefined;
    await act(async () => {
      request = result.current.loadNotifications();
    });

    expect(result.current.isLoading).toBe(true);

    await act(async () => {
      resolveRequest?.(page);
      await request;
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.notifications).toEqual([notification]);
  });

  it("expõe o erro e aciona o tratamento global quando a consulta falha", async () => {
    const error = new HttpServerError("Falha ao carregar notificações", 503);
    mockedGetMyNotifications.mockRejectedValue(error);
    const { result } = await renderHook(() => useNotifications());

    await act(async () => {
      await result.current.loadNotifications();
    });

    expect(result.current.notifications).toEqual([]);
    expect(result.current.notificationsPage).toBeNull();
    expect(result.current.error).toBe("Falha ao carregar notificações");
    expect(result.current.isLoading).toBe(false);
    expect(mockedHandleError).toHaveBeenCalledWith(error);
  });

  it("usa mensagem padrão quando a falha não possui mensagem textual", async () => {
    mockedGetMyNotifications.mockRejectedValue({ status: 503 });
    const { result } = await renderHook(() => useNotifications());

    await act(async () => {
      await result.current.loadNotifications();
    });

    expect(result.current.error).toBe("Não foi possível carregar as notificações.");
  });

  it("limpa as notificações e o erro sem nova chamada HTTP", async () => {
    mockedGetMyNotifications
      .mockResolvedValueOnce(page)
      .mockRejectedValueOnce(new HttpServerError("Falha temporária", 503));
    const { result } = await renderHook(() => useNotifications());

    await act(async () => {
      await result.current.loadNotifications();
    });
    await act(async () => {
      await result.current.loadNotifications();
    });
    expect(result.current.error).toBe("Falha temporária");

    await act(async () => {
      result.current.clearNotifications();
    });

    expect(result.current.notifications).toEqual([]);
    expect(result.current.notificationsPage).toBeNull();
    expect(result.current.error).toBeNull();
    expect(mockedGetMyNotifications).toHaveBeenCalledTimes(2);
  });
});
