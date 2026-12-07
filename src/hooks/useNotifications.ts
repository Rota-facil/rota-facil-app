import { useCallback, useState } from "react";
import type {
  NotificationEntity,
  NotificationListParams,
  NotificationPageEntity,
} from "@/core/entity/notificationEntity";

const NOTIFICATIONS_UNAVAILABLE_MESSAGE =
  "As notificações estão temporariamente indisponíveis. Tente novamente mais tarde.";

function useNotifications() {
  const [notifications, setNotifications] = useState<NotificationEntity[]>([]);
  const [notificationsPage, setNotificationsPage] = useState<NotificationPageEntity | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async (params?: NotificationListParams) => {
    // Temporariamente desativado até o backend disponibilizar um endpoint válido.
    void params;
    setIsLoading(true);
    setError(NOTIFICATIONS_UNAVAILABLE_MESSAGE);
    setNotifications([]);
    setNotificationsPage(null);
    setIsLoading(false);

    return null;
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
    setNotificationsPage(null);
    setError(null);
  }, []);

  return {
    notifications,
    notificationsPage,
    isLoading,
    error,
    loadNotifications,
    clearNotifications,
  };
}

export { useNotifications };
