import { describe, expect, it } from "bun:test";
import type { TripEntity, TripProgress } from "@/core/entity/tripEntity";
import { TripRouteProgressService } from "@/core/service/tripRouteProgressService";

function createTrip(progress: TripProgress = "NOT_STARTED"): TripEntity {
  return {
    actualStatus: "Em andamento",
    bus: {
      capacity: 40,
      driver: { email: "motorista@example.com", id: "driver-1", name: "Motorista" },
      id: "bus-1",
      plate: "ABC1D23",
      prefectureId: "prefecture-1",
    },
    createdAt: "2026-12-08T10:00:00Z",
    id: "trip-1",
    latitude: -3.73,
    longitude: -38.52,
    name: "Rota Centro",
    reasonOfCancellation: null,
    route: {
      boardPoints: [
        { id: "board-1", latitude: -3.73, longitude: -38.52, name: "Parada 1" },
        { id: "board-2", latitude: -3.74, longitude: -38.53, name: "Parada 2" },
      ],
      going: "06:00",
      goingFinish: "07:00",
      id: "route-1",
      institutions: [{ id: "institution-1", latitude: -3.75, longitude: -38.54, name: "Escola" }],
      name: "Rota Centro",
      returnFinish: "13:00",
      returning: "12:00",
      shift: "MORNING",
    },
    students: 2,
    tripStatus:
      progress === "NOT_STARTED"
        ? []
        : [
            {
              createdAt: "2026-12-08T06:00:00Z",
              delay: "PUNCTUAL",
              description: progress,
              id: "status-1",
              progress,
            },
          ],
  };
}

function withStatuses(trip: TripEntity, progress: TripProgress[]): TripEntity {
  return {
    ...trip,
    tripStatus: progress.map((currentProgress, index) => ({
      createdAt: `2026-12-08T0${6 + index}:00:00Z`,
      delay: "PUNCTUAL",
      description: currentProgress,
      id: `status-${index + 1}`,
      progress: currentProgress,
    })),
  };
}

describe("Progresso da rota da viagem", () => {
  it("inicia sem pontos concluídos e marca a primeira parada ao começar", () => {
    const notStarted = TripRouteProgressService.calculate(createTrip());
    expect(notStarted).toMatchObject({
      completedPoints: 0,
      direction: "going",
      phase: "not-started",
      percentage: 0,
      progressTotalPoints: 3,
    });
    expect(notStarted.points.map((point) => point.status)).toEqual([
      "pending",
      "pending",
      "pending",
    ]);

    const going = TripRouteProgressService.calculate(
      withStatuses(createTrip(), ["STARTED", "BOARD_POINT_ARRIVAL"]),
    );
    expect(going).toMatchObject({ completedPoints: 1, phase: "going", percentage: 33 });
    expect(going.points.map((point) => point.status)).toEqual(["completed", "current", "pending"]);
  });

  it("conclui a ida e aguarda o início do retorno", () => {
    const arrival = TripRouteProgressService.calculate(
      withStatuses(createTrip(), ["STARTED", "BOARD_POINT_ARRIVAL", "INSTITUTION_ARRIVAL"]),
    );
    const waiting = TripRouteProgressService.calculate(
      withStatuses(createTrip(), ["STARTED", "STARTED_FINISHED"]),
    );

    expect(arrival).toMatchObject({ completedPoints: 3, phase: "going", percentage: 100 });
    expect(arrival.points.every((point) => point.status === "completed")).toBe(true);
    expect(waiting).toMatchObject({ phase: "waiting-return", percentage: 100 });
  });

  it("inverte a ordem dos pontos no retorno e finaliza em cem por cento", () => {
    const returning = TripRouteProgressService.calculate(
      withStatuses(createTrip(), ["STARTED_FINISHED", "RETURN_STARTED"]),
    );
    expect(returning).toMatchObject({
      completedPoints: 0,
      direction: "returning",
      phase: "returning",
      percentage: 0,
      progressTotalPoints: 2,
    });
    expect(returning.points.map((point) => point.id)).toEqual([
      "institution-1",
      "board-2",
      "board-1",
    ]);

    const finished = TripRouteProgressService.calculate(
      withStatuses(createTrip(), ["STARTED_FINISHED", "RETURN_STARTED", "RETURN_FINISHED"]),
    );
    expect(finished).toMatchObject({
      completedPoints: 2,
      direction: "returning",
      phase: "finished",
      percentage: 100,
    });
  });

  it("representa viagem cancelada sem ponto atual", () => {
    const cancelled = TripRouteProgressService.calculate(createTrip("CANCELLED"));

    expect(cancelled).toMatchObject({ phase: "cancelled", percentage: 0 });
    expect(cancelled.points.every((point) => point.status === "pending")).toBe(true);
  });

  it("diferencia retorno iniciado no último status e processa pontos do retorno", () => {
    const waitingReturn = TripRouteProgressService.calculate(
      withStatuses(createTrip(), ["STARTED_FINISHED", "RETURN_STARTED"]),
    );
    expect(waitingReturn.completedPoints).toBe(0);
    expect(waitingReturn.points[0]?.status).toBe("current");

    const returning = TripRouteProgressService.calculate(
      withStatuses(createTrip(), ["STARTED_FINISHED", "RETURN_STARTED", "BOARD_POINT_ARRIVAL"]),
    );
    expect(returning.completedPoints).toBe(1);
    expect(returning.points[0]?.status).toBe("completed");
  });
});
