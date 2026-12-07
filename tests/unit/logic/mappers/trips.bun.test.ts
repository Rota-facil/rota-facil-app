import { describe, expect, it } from "bun:test";
import { tripMapper } from "@/core/mappers/tripMapper";
import type { TripPresenceDTO } from "@/http/dto/tripDTO";

describe("Conversão de viagens e participações para o domínio", () => {
  it("converte student da participação para user de domínio", () => {
    const participation = {
      id: "participation-1",
      student: {
        id: "student-1",
        name: "Aluno",
        email: "aluno@example.com",
      },
      institution: {
        id: "institution-1",
        name: "Escola",
        latitude: -3.73,
        longitude: -38.52,
      },
      boardPoint: {
        id: "board-point-1",
        name: "Parada",
        latitude: -3.74,
        longitude: -38.53,
      },
      presence: "CHECKIN" as const,
      going: true,
      return_: false,
    };

    expect(tripMapper.toTripUserEntity(participation).user).toEqual(participation.student);
  });

  it("converte vehicle da viagem para bus de domínio", () => {
    const vehicle = {
      id: "vehicle-1",
      driver: { id: "driver-1", name: "Motorista", email: "driver@example.com" },
      prefectureId: "prefecture-1",
      capacity: 40,
      plate: "ABC1D23",
      vehicleType: "BUS",
      active: true,
    };

    expect(tripMapper.toBusEntity(vehicle)).toEqual({
      id: "vehicle-1",
      driver: vehicle.driver,
      prefectureId: "prefecture-1",
      capacity: 40,
      plate: "ABC1D23",
    });
  });

  it("normaliza presença ausente para pendente", () => {
    const participation = {
      id: "participation-1",
      student: { id: "student-1", name: "Aluno", email: "aluno@example.com" },
      institutionName: "Escola",
      boardPointName: "Parada",
      presence: "UNKNOWN" as unknown as TripPresenceDTO,
      score: 0,
      going: true,
      return_: false,
    };

    expect(tripMapper.toSimpleTripUserEntity(participation).presence).toBe("PENDING");
  });
});
