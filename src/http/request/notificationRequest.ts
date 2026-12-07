import type {
  NotificationListParamsDTO,
  NotificationPageResponseDTO,
} from "../dto/notificationDTO";

const NotificationRequest = {
  async getMyNotifications(
    accessToken: string,
    params?: NotificationListParamsDTO,
  ): Promise<NotificationPageResponseDTO> {
    // Temporariamente desativado: /notifications/my retorna 401 e não está
    // presente no contrato OpenAPI publicado pelo backend.
    void accessToken;

    return {
      content: [],
      page: {
        size: params?.size ?? 0,
        number: params?.page ?? 0,
        totalElements: 0,
        totalPages: 0,
      },
    };
  },
};

export { NotificationRequest };
