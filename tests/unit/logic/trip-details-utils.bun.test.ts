import { describe, expect, it } from "bun:test";
import type { TripEntity } from "@/core/entity/tripEntity";
import {
  formatTripTime,
  getCurrentProgress,
  getPrimaryBoardPointName,
  getPrimaryInstitutionName,
  getProgressSummary,
  getStudentInitials,
  getTripDetailsPermissions,
  getTripPresenceLabel,
  getTripShiftLabel,
  getTripStatusLabel,
  isTripCancelled,
  isTripFinished,
  isTripInProgress,
  isTripNotStarted,
  isTripWaitingReturn,
} from "@/presentation/shared/components/templates/tripDetailsTemplate/utils";

const trip = (progress?: TripEntity["tripStatus"][number]["progress"]): TripEntity => ({
  actualStatus: "Status customizado",
  bus: {} as TripEntity["bus"],
  createdAt: "2026-12-09T08:00:00Z",
  id: "trip-1",
  latitude: 0,
  longitude: 0,
  name: "Rota",
  reasonOfCancellation: null,
  route: {
    boardPoints: [{ id: "point", latitude: 1, longitude: 1, name: "Ponto" }],
    going: "07:30",
    goingFinish: "08:30",
    id: "route",
    institutions: [{ id: "school", latitude: 1, longitude: 1, name: "Escola" }],
    name: "Rota",
    returnFinish: "17:30",
    returning: "16:30",
    shift: "MORNING",
  },
  students: 3,
  tripStatus: progress
    ? [{ createdAt: "2026-12-09", delay: "PUNCTUAL", description: "", id: "status", progress }]
    : [],
});

describe("regras compartilhadas de detalhes da viagem", () => {
  it("normaliza estados, rótulos e nomes da rota", () => {
    expect(getCurrentProgress(trip())).toBe("NOT_STARTED");
    expect(isTripNotStarted(trip("NOT_STARTED"))).toBe(true);
    expect(isTripWaitingReturn(trip("STARTED_FINISHED"))).toBe(true);
    expect(isTripCancelled(trip("CANCELLED"))).toBe(true);
    expect(isTripFinished(trip("RETURN_FINISHED"))).toBe(true);
    for (const progress of [
      "STARTED",
      "RETURN_STARTED",
      "INSTITUTION_ARRIVAL",
      "BOARD_POINT_ARRIVAL",
    ] as const) {
      expect(isTripInProgress(trip(progress))).toBe(true);
    }
    expect(getTripStatusLabel(trip("STARTED"))).toBe("Em andamento");
    expect(getTripStatusLabel(trip())).toBe("Aguardando");
    expect(getTripShiftLabel("MORNING")).toBe("Manhã");
    expect(getTripShiftLabel("AFTERNOON")).toBe("Tarde");
    expect(getTripShiftLabel("NIGHT")).toBe("Noite");
    expect(getTripPresenceLabel("CHECKIN")).toBe("Check-in");
    expect(getTripPresenceLabel("PENDING")).toBe("Pendente");
    expect(getTripPresenceLabel("ABSENT")).toBe("Ausente");
    expect(formatTripTime("07:30:00")).toBe("07:30");
    expect(formatTripTime("")).toBe("Não informado");
    expect(formatTripTime("sem horário")).toBe("sem horário");
    expect(getPrimaryBoardPointName(trip())).toBe("Ponto");
    expect(getPrimaryInstitutionName(trip())).toBe("Escola");
    expect(getStudentInitials("Ana Souza")).toBe("AS");
    expect(getStudentInitials("   ")).toBe("?");
  });

  it("resume presenças com e sem alunos", () => {
    const user = (presence: "CHECKIN" | "PENDING" | "ABSENT") => ({
      boardPointName: "Ponto",
      going: true,
      id: presence,
      institutionName: "Escola",
      presence,
      returning: true,
      score: 0,
      user: { email: "a@test.com", id: presence, name: "Aluno" },
    });
    expect(getProgressSummary([user("CHECKIN"), user("PENDING"), user("ABSENT")], 9)).toEqual({
      absent: 1,
      checkedIn: 1,
      pending: 1,
      percentage: 33,
      total: 3,
    });
    expect(getProgressSummary([], 2).total).toBe(2);
    expect(getProgressSummary([], -1).total).toBe(0);
  });

  it("aplica permissões por papel e estado", () => {
    const notStarted = trip("NOT_STARTED");
    const inProgress = trip("STARTED");
    const finished = trip("RETURN_FINISHED");
    const driver = getTripDetailsPermissions({
      context: "driver",
      isAssignedDriver: true,
      trip: notStarted,
    });
    expect(driver.canStartTrip).toBe(true);
    expect(driver.canCancelTrip).toBe(true);
    expect(driver.canRateStudents).toBe(false);
    expect(
      getTripDetailsPermissions({ context: "driver", isAssignedDriver: true, trip: inProgress }),
    ).toMatchObject({
      canCheckIn: false,
      canOpenNavigation: true,
      canShowCheckInQrCode: true,
    });
    expect(
      getTripDetailsPermissions({ context: "driver", isAssignedDriver: true, trip: finished })
        .canRateStudents,
    ).toBe(true);
    expect(
      getTripDetailsPermissions({ context: "student", isStudentJoined: false, trip: notStarted })
        .canJoinTrip,
    ).toBe(true);
    expect(
      getTripDetailsPermissions({
        context: "student",
        isStudentJoined: true,
        studentPresence: "PENDING",
        trip: inProgress,
      }),
    ).toMatchObject({ canCheckIn: true, canLeaveTrip: true });
    expect(
      getTripDetailsPermissions({
        context: "student",
        isStudentJoined: true,
        studentPresence: "CHECKIN",
        trip: finished,
      }).canRateDriver,
    ).toBe(true);
    expect(
      getTripDetailsPermissions({
        context: "student",
        isStudentJoined: true,
        studentPresence: "CHECKIN",
        trip: trip("CANCELLED"),
      }).canCheckIn,
    ).toBe(false);
  });
});
