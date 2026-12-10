import { describe, expect, it } from "bun:test";
import type { TripEntity } from "@/core/entity/tripEntity";
import {
  formatTripTime,
  getPrimaryBoardPointName,
  getPrimaryInstitutionName,
  getStatusColor,
  getTripShiftLabel,
  getTripStatusLabel,
} from "@/presentation/shared/components/molecules/tripCard/utils";

const trip = (progress?: TripEntity["tripStatus"][number]["progress"]): TripEntity => ({
  actualStatus: "Status alternativo",
  bus: {} as TripEntity["bus"],
  createdAt: "2026-12-09",
  id: "trip",
  latitude: 0,
  longitude: 0,
  name: "Rota",
  reasonOfCancellation: null,
  route: {
    boardPoints: [],
    going: "07:30",
    goingFinish: "08:30",
    id: "route",
    institutions: [],
    name: "Centro",
    returnFinish: "17:30",
    returning: "16:30",
    shift: "MORNING",
  },
  students: 0,
  tripStatus: progress
    ? [{ createdAt: "2026-12-09", delay: "PUNCTUAL", description: "", id: "status", progress }]
    : [],
});

describe("regras do cartão de viagem", () => {
  it("formata turno, status, horários e nomes ausentes", () => {
    expect(getTripShiftLabel("MORNING")).toBe("Manhã");
    expect(getTripShiftLabel("AFTERNOON")).toBe("Tarde");
    expect(getTripShiftLabel("NIGHT")).toBe("Noite");
    expect(getTripStatusLabel(trip("STARTED"))).toBe("Em andamento");
    expect(getTripStatusLabel(trip())).toBe("Status alternativo");
    expect(getTripStatusLabel({ ...trip(), actualStatus: "" })).toBe("Status indisponível");
    expect(formatTripTime("07:30:00")).toBe("07:30");
    expect(formatTripTime("não informado")).toBe("não informado");
    expect(getPrimaryBoardPointName(trip())).toBe("Ponto de embarque não informado");
    expect(getPrimaryInstitutionName(trip())).toBe("Instituição não informada");
  });

  it("escolhe cores para cancelada, finalizada e demais estados", () => {
    expect(getStatusColor(trip("CANCELLED")).text).toBe("text-red-600");
    expect(getStatusColor(trip("RETURN_FINISHED")).text).toBe("text-emerald-600");
    expect(getStatusColor(trip("STARTED")).text).toBe("text-blue-700");
  });
});
