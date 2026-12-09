import { describe, expect, it, jest } from "@jest/globals";
import { NotificationService } from "@/core/service/notificationService";
import { PlaceService } from "@/core/service/placeService";
import { getRequiredAccessToken } from "@/core/service/sessionTokenService";
import { NotificationRequest } from "@/http/request/notificationRequest";
import { PlaceRequest } from "@/http/request/placeRequest";

jest.mock("@/core/service/sessionTokenService", () => ({
  getRequiredAccessToken: jest.fn(),
}));

jest.mock("@/http/request/placeRequest", () => ({
  PlaceRequest: {
    getBoardPoints: jest.fn(),
    getInstitutions: jest.fn(),
  },
}));

jest.mock("@/http/request/notificationRequest", () => ({
  NotificationRequest: {
    getMyNotifications: jest.fn(),
  },
}));

const mockedGetRequiredAccessToken = jest.mocked(getRequiredAccessToken);
const mockedGetBoardPoints = jest.mocked(PlaceRequest.getBoardPoints);
const mockedGetInstitutions = jest.mocked(PlaceRequest.getInstitutions);
const mockedGetMyNotifications = jest.mocked(NotificationRequest.getMyNotifications);

const page = {
  content: [
    {
      createdAt: "2026-12-08T10:00:00Z",
      id: "place-1",
      latitude: -3.73,
      longitude: -38.52,
      name: "Parada Central",
    },
  ],
  page: { number: 0, size: 10, totalElements: 1, totalPages: 1 },
};

describe("Serviços de locais e notificações", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedGetRequiredAccessToken.mockResolvedValue("token-de-teste");
  });

  it("carrega instituições com token e paginação e mapeia a resposta", async () => {
    mockedGetInstitutions.mockResolvedValue(page);

    await expect(PlaceService.getInstitutions({ page: 0, size: 10 })).resolves.toEqual({
      content: page.content,
      page: page.page,
    });
    expect(mockedGetInstitutions).toHaveBeenCalledWith("token-de-teste", { page: 0, size: 10 });
  });

  it("carrega pontos de embarque sem inventar parâmetros", async () => {
    mockedGetBoardPoints.mockResolvedValue(page);

    await expect(PlaceService.getBoardPoints()).resolves.toEqual({
      content: page.content,
      page: page.page,
    });
    expect(mockedGetBoardPoints).toHaveBeenCalledWith("token-de-teste", undefined);
  });

  it("carrega e mapeia a página de notificações", async () => {
    const notificationPage = {
      content: [
        {
          createdAt: "2026-12-08T10:00:00Z",
          id: "notification-1",
          message: "Viagem iniciada.",
          notificationType: "TRIP_STARTED" as const,
          priority: "HIGH" as const,
          read: false,
          recipientId: "user-1",
          recipientType: "STUDENT" as const,
          targetId: "trip-1",
          targetType: "TRIP" as const,
          title: "Viagem iniciada",
        },
      ],
      page: { number: 0, size: 3, totalElements: 1, totalPages: 1 },
    };
    mockedGetMyNotifications.mockResolvedValue(notificationPage);

    await expect(NotificationService.getMyNotifications({ page: 0, size: 3 })).resolves.toEqual(
      notificationPage,
    );
    expect(mockedGetMyNotifications).toHaveBeenCalledWith("token-de-teste", { page: 0, size: 3 });
  });

  it("propaga falha ao obter token antes de chamar a fronteira HTTP", async () => {
    const error = new Error("sessão expirada");
    mockedGetRequiredAccessToken.mockRejectedValue(error);

    await expect(PlaceService.getBoardPoints()).rejects.toBe(error);
    expect(mockedGetBoardPoints).not.toHaveBeenCalled();
  });
});
