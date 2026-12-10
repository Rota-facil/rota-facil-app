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

  it("converte viagem completa, rota, status, paginação e listas", () => {
    const status = {
      id: "status-1",
      progress: "STARTED" as const,
      delay: "PUNCTUAL" as const,
      description: "Em andamento",
      createdAt: "2026-01-01T10:00:00Z",
    };
    const dto = {
      id: "trip-1",
      name: "Rota manhã",
      reasonOfCancellation: null,
      students: 0,
      latitude: -3.73,
      longitude: -38.52,
      createdAt: "2026-01-01T09:00:00Z",
      actualStatus: "STARTED" as const,
      tripStatus: [status],
      vehicle: {
        id: "vehicle-1",
        driver: { id: "driver-1", name: "Motorista", email: "driver@example.com" },
        prefectureId: "prefecture-1",
        capacity: 40,
        plate: "ABC1D23",
        vehicleType: "BUS",
        active: true,
      },
      route: {
        id: "route-1",
        name: "Rota A",
        shift: "MORNING" as const,
        going: "08:00",
        return_: "17:00",
        goingFinish: "12:00",
        returnFinish: "18:00",
        institutions: [{ id: "institution-1", name: "Escola", latitude: -3.73, longitude: -38.52 }],
        boardPoints: [{ id: "board-1", name: "Parada", latitude: -3.74, longitude: -3.53 }],
      },
    };

    const entity = tripMapper.toEntity(dto);
    expect(entity.id).toBe("trip-1");
    expect(entity.bus.plate).toBe("ABC1D23");
    expect(entity.route.institutions[0].name).toBe("Escola");
    expect(entity.tripStatus[0].progress).toBe("STARTED");
    expect(tripMapper.toEntityList([dto])).toHaveLength(1);
    expect(
      tripMapper.toPageEntity({
        content: [dto],
        page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
      }),
    ).toMatchObject({ page: { size: 10, number: 0, totalPages: 1 } });
  });

  it("normaliza todas as formas públicas de presença", () => {
    const base = {
      id: "participation-1",
      student: { id: "student-1", name: "Aluno", email: "aluno@example.com" },
      institutionName: "Escola",
      boardPointName: "Parada",
      score: 5,
      going: true,
      return_: false,
    };

    expect(tripMapper.toSimpleTripUserEntity({ ...base, presence: "Check-in" }).presence).toBe(
      "CHECKIN",
    );
    expect(tripMapper.toSimpleTripUserEntity({ ...base, presence: "Pendente" }).presence).toBe(
      "PENDING",
    );
    expect(tripMapper.toSimpleTripUserEntity({ ...base, presence: "Ausente" }).presence).toBe(
      "ABSENT",
    );
  });
});
