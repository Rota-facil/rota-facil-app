import { describe, expect, it } from "bun:test";
import { NotificationRequest } from "@/http/request/notificationRequest";
import { stubHttpClientMethod } from "./http-client-double";

describe("Listagem das notificações do usuário", () => {
  it("consulta a rota real com paginação e Bearer", async () => {
    const accessToken = "token-de-teste";
    const getRequest = stubHttpClientMethod("get", () =>
      Promise.resolve({
        content: [],
        page: {
          size: 3,
          number: 0,
          totalElements: 0,
          totalPages: 0,
        },
      }),
    );

    try {
      await NotificationRequest.getMyNotifications(accessToken, { page: 0, size: 3 });

      expect(getRequest.calls).toContainEqual([
        "/notifications/my?page=0&size=3",
        { headers: { Authorization: `Bearer ${accessToken}` } },
      ]);
    } finally {
      getRequest.restore();
    }
  });
});
