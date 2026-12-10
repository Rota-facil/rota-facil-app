import { describe, expect, it } from "bun:test";
import type { LocationObject } from "expo-location";
import { busMapper } from "@/core/mappers/busMapper";
import { driverMapper } from "@/core/mappers/driverMapper";
import { isValidUserLocation, userLocationMapper } from "@/core/mappers/userLocationMapper";
import type { BusResponseDTO } from "@/http/dto/busDTO";
import type { UserDTO } from "@/http/dto/UserDTO";

const bus: BusResponseDTO = {
  capacity: 40,
  createdAt: "2026-12-08T10:00:00Z",
  driver: {
    email: "motorista@example.com",
    id: "driver-1",
    name: "Motorista Teste",
  },
  id: "bus-1",
  plate: "ABC1D23",
  prefectureId: "prefecture-1",
  status: "OPERATION",
};

const driver: UserDTO = {
  active: true,
  completedTrips: 8,
  cpf: "12345678901",
  createdAt: "2026-12-08T10:00:00Z",
  email: "motorista@example.com",
  id: "driver-1",
  name: "Motorista Teste",
  prefecture: { id: "prefecture-1", name: "Fortaleza", region: "CE" },
  role: "DRIVER",
  score: 4.8,
  status: "AVAILABLE",
  trips: 10,
};

function locationWith(
  overrides: Partial<LocationObject["coords"]> & { timestamp?: number } = {},
): LocationObject {
  return {
    coords: {
      accuracy: 5,
      altitude: 10,
      altitudeAccuracy: 2,
      heading: 90,
      latitude: -3.73,
      longitude: -38.52,
      speed: 12,
      ...overrides,
    },
    timestamp: overrides.timestamp ?? 1_700_000_000_000,
  } as LocationObject;
}

describe("Mapeamento de transporte", () => {
  it("converte ônibus e usa o papel padrão do motorista", () => {
    expect(busMapper.toEntity(bus)).toEqual({
      capacity: 40,
      createdAt: "2026-12-08T10:00:00Z",
      driver: {
        email: "motorista@example.com",
        id: "driver-1",
        name: "Motorista Teste",
        role: "DRIVER",
      },
      id: "bus-1",
      plate: "ABC1D23",
      prefectureId: "prefecture-1",
      status: "OPERATION",
    });
  });

  it("converte motorista com ônibus e preserva a ausência do veículo", () => {
    expect(driverMapper.toEntity(driver, bus).bus).toEqual({
      capacity: 40,
      id: "bus-1",
      plate: "ABC1D23",
      prefectureId: "prefecture-1",
      status: "OPERATION",
    });
    expect(driverMapper.toEntity(driver, null).bus).toBeNull();
  });
});

describe("Validação da localização do usuário", () => {
  it("normaliza metadados opcionais não finitos e mantém coordenada válida", () => {
    expect(
      userLocationMapper.toEntity(
        locationWith({ accuracy: Number.NaN, altitude: Number.POSITIVE_INFINITY, speed: null }),
      ),
    ).toEqual({
      accuracy: null,
      altitude: null,
      heading: 90,
      latitude: -3.73,
      longitude: -38.52,
      speed: null,
      timestamp: 1_700_000_000_000,
    });
  });

  it("rejeita latitude, longitude ou timestamp fora dos limites", () => {
    expect(userLocationMapper.toEntity(locationWith({ latitude: 91 }))).toBeNull();
    expect(userLocationMapper.toEntity(locationWith({ longitude: -181 }))).toBeNull();
    expect(userLocationMapper.toEntity(locationWith({ timestamp: Number.NaN }))).toBeNull();
    expect(
      isValidUserLocation({
        accuracy: null,
        altitude: null,
        heading: null,
        latitude: 0,
        longitude: 0,
        speed: null,
        timestamp: 0,
      }),
    ).toBe(true);
  });
});
