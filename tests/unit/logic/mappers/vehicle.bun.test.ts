import { describe, expect, it } from "bun:test";
import { busMapper } from "@/core/mappers/busMapper";
import type { BusResponseDTO } from "@/http/dto/busDTO";

describe("Conversão de veículo para o modelo da aplicação", () => {
  it("converte a resposta de veículo para a entidade usada pela UI", () => {
    const dto: BusResponseDTO = {
      id: "vehicle-1",
      prefectureId: "prefecture-1",
      capacity: 40,
      plate: "ABC1D23",
      createdAt: "2026-12-07T10:00:00Z",
      driver: {
        id: "driver-1",
        name: "Motorista",
        email: "motorista@example.com",
        role: "DRIVER",
      },
      status: "ACTIVE",
    };

    expect(busMapper.toEntity(dto)).toEqual({
      id: "vehicle-1",
      prefectureId: "prefecture-1",
      capacity: 40,
      plate: "ABC1D23",
      createdAt: "2026-12-07T10:00:00Z",
      driver: dto.driver,
      status: "ACTIVE",
    });
  });

  it("preserva status vazio sem inventar um valor padrão", () => {
    const dto = {
      id: "vehicle-2",
      prefectureId: "prefecture-1",
      capacity: 0,
      plate: "",
      createdAt: "2026-12-07T10:00:00Z",
      driver: {
        id: "driver-2",
        name: "Motorista",
        email: "motorista@example.com",
        role: "DRIVER" as const,
      },
      status: "",
    };

    expect(busMapper.toEntity(dto).status).toBe("");
  });
});
