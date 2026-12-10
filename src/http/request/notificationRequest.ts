import type {
  NotificationListParamsDTO,
  NotificationPageResponseDTO,
} from "../dto/notificationDTO";
import { httpClient } from "../httpClient/httpClient";

const NotificationRequest = {
  async getMyNotifications(
    accessToken: string,
    params?: NotificationListParamsDTO,
  ): Promise<NotificationPageResponseDTO> {
    const queryParams = new URLSearchParams();

    if (params?.page !== undefined) {
      queryParams.set("page", String(params.page));
    }

    if (params?.size !== undefined) {
      queryParams.set("size", String(params.size));
    }

    const query = queryParams.toString();
    const path = query ? `/notifications/my?${query}` : "/notifications/my";

    return httpClient.get<NotificationPageResponseDTO>(path, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },
};

export { NotificationRequest };
