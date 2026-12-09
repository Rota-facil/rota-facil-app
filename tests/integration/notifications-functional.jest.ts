import { describe, expect, it } from "@jest/globals";
import { HttpResponse, http } from "msw";
import { NotificationRequest } from "@/http/request/notificationRequest";
import { MswServer } from "../mocks/server";

const API_URL = "https://api.example.com";
const ACCESS_TOKEN = "integration-token";

describe("Notificações funcionais — NotificationRequest", () => {
  it("consulta notificações com paginação e autenticação", async () => {
    MswServer.use(
      http.get(`${API_URL}/notifications/my`, ({ request }) => {
        expect(request.headers.get("authorization")).toBe(`Bearer ${ACCESS_TOKEN}`);
        expect(new URL(request.url).search).toBe("?page=1&size=20");
        return HttpResponse.json({
          content: [
            {
              id: "notification-a",
              recipientId: "student-a",
              targetId: "trip-a",
              recipientType: "STUDENT",
              notificationType: "TRIP_STARTED",
              title: "Viagem iniciada",
              message: "A viagem começou",
              targetType: "TRIP",
              priority: "HIGH",
              read: false,
              createdAt: "2026-12-09T00:00:00Z",
            },
          ],
          page: { size: 20, number: 1, totalElements: 1, totalPages: 1 },
        });
      }),
    );

    await expect(
      NotificationRequest.getMyNotifications(ACCESS_TOKEN, { page: 1, size: 20 }),
    ).resolves.toMatchObject({ page: { number: 1 }, content: [{ id: "notification-a" }] });
  });
});
