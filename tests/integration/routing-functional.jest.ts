import { describe, expect, it } from "@jest/globals";
import { HttpResponse, http } from "msw";
import { RoutingService } from "@/core/service/routingService";
import { MswServer } from "../mocks/server";

const OSRM_URL = "https://router.project-osrm.org";

describe("Roteamento funcional — RoutingService e OSRM", () => {
  it("CT-013 — converte geometria OSRM para a entidade de rota", async () => {
    MswServer.use(
      http.get(`${OSRM_URL}/route/v1/driving/*`, ({ request }) => {
        const url = new URL(request.url);
        expect(url.search).toBe("?overview=full&geometries=geojson");
        return HttpResponse.json({
          code: "Ok",
          routes: [
            {
              distance: 1200,
              duration: 480,
              geometry: {
                type: "LineString",
                coordinates: [
                  [-38.52, -3.73],
                  [-38.51, -3.72],
                ],
              },
            },
          ],
        });
      }),
    );

    await expect(
      RoutingService.calculateRoute([
        { latitude: -3.73, longitude: -38.52 },
        { latitude: -3.72, longitude: -38.51 },
      ]),
    ).resolves.toEqual({
      distanceInMeters: 1200,
      durationInSeconds: 480,
      coordinates: [
        { latitude: -3.73, longitude: -38.52 },
        { latitude: -3.72, longitude: -38.51 },
      ],
    });
  });

  it("retorna nulo quando o OSRM não entrega geometria utilizável", async () => {
    MswServer.use(
      http.get(`${OSRM_URL}/route/v1/driving/*`, () =>
        HttpResponse.json({ code: "Ok", routes: [{ distance: 0, duration: 0 }] }),
      ),
    );

    await expect(
      RoutingService.calculateRoute([
        { latitude: -3.73, longitude: -38.52 },
        { latitude: -3.72, longitude: -38.51 },
      ]),
    ).resolves.toBeNull();
  });

  it("propaga falha HTTP do serviço de roteamento", async () => {
    MswServer.use(
      http.get(`${OSRM_URL}/route/v1/driving/*`, () =>
        HttpResponse.json({ message: "OSRM indisponível" }, { status: 503 }),
      ),
    );

    await expect(
      RoutingService.calculateRoute([
        { latitude: -3.73, longitude: -38.52 },
        { latitude: -3.72, longitude: -38.51 },
      ]),
    ).rejects.toMatchObject({ status: 503 });
  });
});
