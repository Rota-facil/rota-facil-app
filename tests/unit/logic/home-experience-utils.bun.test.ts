import { describe, expect, it } from "bun:test";
import type { TripEntity } from "@/core/entity/tripEntity";
import {
  getFirstName as getDriverFirstName,
  getGreeting as getDriverGreeting,
  getDriverInfoDescription,
  getDriverMainState,
  getDriverOperationSteps,
  getRouteContext as getDriverRouteContext,
  getStepBackground as getDriverStepBackground,
} from "@/presentation/driver/components/organisms/driverHomeExperience/utils";
import {
  getFormattedDate,
  getFirstName as getStudentFirstName,
  getGreeting as getStudentGreeting,
  getStudentJourneySteps,
  getStudentMainState,
  getRouteContext as getStudentRouteContext,
  getStepBackground as getStudentStepBackground,
} from "@/presentation/student/components/organisms/studentHomeExperience/utils";

const baseTrip = (progress: TripEntity["tripStatus"][number]["progress"]): TripEntity => ({
  actualStatus: progress,
  bus: {
    capacity: 40,
    driver: { email: "driver@test.com", id: "driver-1", name: "Motorista" },
    id: "bus-1",
    plate: "ABC-1234",
    prefectureId: "prefecture-1",
  },
  createdAt: "2026-12-09T08:00:00Z",
  id: "trip-1",
  latitude: -3.73,
  longitude: -38.52,
  name: "Rota Centro",
  reasonOfCancellation: null,
  route: {
    boardPoints: [{ id: "point-1", latitude: 1, longitude: 1, name: "Praça Central" }],
    going: "07:30",
    goingFinish: "08:30",
    id: "route-1",
    institutions: [{ id: "school-1", latitude: 1, longitude: 1, name: "Escola Municipal" }],
    name: "Centro",
    returnFinish: "17:30",
    returning: "16:30",
    shift: "MORNING",
  },
  students: 1,
  tripStatus: [
    {
      createdAt: "2026-12-09T08:00:00Z",
      delay: "PUNCTUAL",
      description: progress,
      id: "status-1",
      progress,
    },
  ],
});

describe("decisões da Home do motorista", () => {
  it("representa viagem cancelada, finalizada, em andamento e pronta", () => {
    const cancelled = { ...baseTrip("CANCELLED"), reasonOfCancellation: "Veículo indisponível" };
    expect(getDriverMainState({ canStartTrip: false, trip: cancelled }).title).toBe(
      "Viagem cancelada",
    );
    expect(getDriverOperationSteps(cancelled)).toHaveLength(4);

    expect(
      getDriverMainState({ canStartTrip: false, trip: baseTrip("RETURN_FINISHED") }).title,
    ).toBe("Viagem finalizada");
    expect(getDriverOperationSteps(baseTrip("RETURN_FINISHED"))).toHaveLength(3);
    expect(getDriverMainState({ canStartTrip: false, trip: baseTrip("STARTED") }).title).toBe(
      "Em operação",
    );
    expect(getDriverMainState({ canStartTrip: true, trip: baseTrip("NOT_STARTED") }).title).toBe(
      "Pronto para começar",
    );
    expect(getDriverMainState({ canStartTrip: false, trip: baseTrip("NOT_STARTED") }).title).toBe(
      "Próxima viagem",
    );
    expect(
      getDriverMainState({ canStartTrip: false, trip: baseTrip("BOARD_POINT_ARRIVAL") }).title,
    ).toBe("Em operação");
  });

  it("calcula mensagens de presença e contexto de rota", () => {
    const trip = baseTrip("STARTED");
    expect(
      getDriverInfoDescription({
        activeTrip: false,
        hasStudentPresenceData: false,
        pendingStudents: 1,
        stateDescription: "estado",
      }),
    ).toBe("estado");
    expect(
      getDriverInfoDescription({
        activeTrip: true,
        hasStudentPresenceData: false,
        pendingStudents: 1,
        stateDescription: "estado",
      }),
    ).toContain("ainda não");
    expect(
      getDriverInfoDescription({
        activeTrip: true,
        hasStudentPresenceData: true,
        pendingStudents: 0,
        stateDescription: "estado",
      }),
    ).toContain("Todos");
    expect(
      getDriverInfoDescription({
        activeTrip: true,
        hasStudentPresenceData: true,
        pendingStudents: 2,
        stateDescription: "estado",
      }),
    ).toContain("2 alunos");
    expect(getDriverRouteContext(trip).directionLabel).toBe("Ida");
    expect(getDriverRouteContext(baseTrip("RETURN_FINISHED")).description).toContain("encerrada");
    expect(getDriverRouteContext(baseTrip("CANCELLED")).description).toContain("interrompida");
    expect(getDriverStepBackground("done")).toBeTruthy();
    expect(getDriverStepBackground("current")).toBeTruthy();
    expect(getDriverStepBackground("cancelled")).toBeTruthy();
    expect(getDriverStepBackground("pending")).toBeTruthy();
    expect(getDriverFirstName(" Ana Souza ")).toBe("Ana");
  });

  it("cobre retorno disponível, preparação e saudação do motorista", () => {
    expect(
      getDriverMainState({ canStartTrip: true, trip: baseTrip("STARTED_FINISHED") }).title,
    ).toBe("Retorno disponível");
    expect(
      getDriverMainState({ canStartTrip: false, trip: baseTrip("STARTED_FINISHED") }).title,
    ).toBe("Aguardando retorno");
    expect(getDriverRouteContext(baseTrip("NOT_STARTED")).description).toContain("preparação");
    const originalGetHours = Date.prototype.getHours;
    for (const [hour, expected] of [
      [8, "Bom dia"],
      [14, "Boa tarde"],
      [20, "Boa noite"],
    ] as const) {
      Date.prototype.getHours = () => hour;
      expect(getDriverGreeting()).toBe(expected);
      expect(getStudentGreeting()).toBe(expected);
    }
    Date.prototype.getHours = originalGetHours;
  });
});

describe("decisões da Home do estudante", () => {
  it("representa estados de cancelamento, conclusão, check-in e preparação", () => {
    const cancelled = { ...baseTrip("CANCELLED"), reasonOfCancellation: "Chuva" };
    expect(
      getStudentMainState({
        checkInConfirmed: false,
        checkInPending: false,
        presenceUnavailable: false,
        trip: cancelled,
        tripCancelled: true,
        tripFinished: false,
        tripInProgress: false,
        tripNotStarted: false,
      }).title,
    ).toBe("Viagem cancelada");
    expect(
      getStudentMainState({
        checkInConfirmed: false,
        checkInPending: false,
        presenceUnavailable: false,
        trip: baseTrip("RETURN_FINISHED"),
        tripCancelled: false,
        tripFinished: true,
        tripInProgress: false,
        tripNotStarted: false,
      }).title,
    ).toBe("Viagem finalizada");
    expect(
      getStudentMainState({
        checkInConfirmed: true,
        checkInPending: false,
        presenceUnavailable: false,
        trip: baseTrip("STARTED"),
        tripCancelled: false,
        tripFinished: false,
        tripInProgress: true,
        tripNotStarted: false,
      }).title,
    ).toBe("Embarque confirmado");
    expect(
      getStudentMainState({
        checkInConfirmed: false,
        checkInPending: true,
        presenceUnavailable: false,
        trip: baseTrip("STARTED"),
        tripCancelled: false,
        tripFinished: false,
        tripInProgress: true,
        tripNotStarted: false,
      }).title,
    ).toBe("Check-in pendente");
    expect(
      getStudentMainState({
        checkInConfirmed: false,
        checkInPending: false,
        presenceUnavailable: true,
        trip: baseTrip("STARTED"),
        tripCancelled: false,
        tripFinished: false,
        tripInProgress: true,
        tripNotStarted: false,
      }).title,
    ).toBe("Viagem em andamento");
    expect(
      getStudentMainState({
        checkInConfirmed: false,
        checkInPending: false,
        presenceUnavailable: false,
        trip: baseTrip("NOT_STARTED"),
        tripCancelled: false,
        tripFinished: false,
        tripInProgress: false,
        tripNotStarted: true,
      }).title,
    ).toBe("Próxima viagem");
  });

  it("monta etapas, contexto de rota e estilos da jornada", () => {
    expect(getStudentJourneySteps(baseTrip("CANCELLED"), "CHECKIN")).toHaveLength(4);
    expect(getStudentJourneySteps(baseTrip("CANCELLED"), "PENDING")[1]?.label).toContain("não");
    expect(getStudentJourneySteps(baseTrip("RETURN_FINISHED"), "CHECKIN")).toHaveLength(3);
    expect(getStudentJourneySteps(baseTrip("STARTED"), "CHECKIN")).toHaveLength(4);
    expect(getStudentJourneySteps(baseTrip("INSTITUTION_ARRIVAL"), null)[3]?.label).toBe(
      "Chegada registrada",
    );
    expect(getStudentRouteContext(baseTrip("STARTED")).description).toContain("percurso");
    expect(getStudentRouteContext(baseTrip("CANCELLED")).description).toContain("interrompida");
    expect(getStudentRouteContext(baseTrip("RETURN_FINISHED")).description).toContain("encerrado");
    expect(getStudentStepBackground("done")).toBeTruthy();
    expect(getStudentStepBackground("current")).toBeTruthy();
    expect(getStudentStepBackground("cancelled")).toBeTruthy();
    expect(getStudentStepBackground("pending")).toBeTruthy();
    expect(getStudentFirstName(" Bruno Lima ")).toBe("Bruno");
  });

  it("cobre mensagens sem justificativa, estado genérico, retorno e data formatada", () => {
    expect(
      getStudentMainState({
        checkInConfirmed: false,
        checkInPending: false,
        presenceUnavailable: false,
        trip: baseTrip("CANCELLED"),
        tripCancelled: true,
        tripFinished: false,
        tripInProgress: false,
        tripNotStarted: false,
      }).description,
    ).toContain("cancelada");
    expect(
      getStudentMainState({
        checkInConfirmed: false,
        checkInPending: false,
        presenceUnavailable: false,
        trip: baseTrip("STARTED_FINISHED"),
        tripCancelled: false,
        tripFinished: false,
        tripInProgress: false,
        tripNotStarted: false,
      }).title,
    ).toBe("Aguardando retorno");
    expect(getStudentJourneySteps(baseTrip("RETURN_FINISHED"), "PENDING")[1]?.label).toContain(
      "não",
    );
    expect(getStudentRouteContext(baseTrip("RETURN_STARTED")).directionLabel).toBe("Volta");
    expect(getFormattedDate()).toBeTruthy();
  });
});
