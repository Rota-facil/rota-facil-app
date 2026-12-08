import type { DriverBusEntity, DriverEntity } from "@/core/entity/driverEntity";
import type { BusResponseDTO } from "@/http/dto/busDTO";
import type { UserDTO } from "@/http/dto/UserDTO";

const driverMapper = {
  toBusEntity(dto: BusResponseDTO): DriverBusEntity {
    return {
      id: dto.id,
      prefectureId: dto.prefectureId,
      capacity: dto.capacity,
      plate: dto.plate,
      status: dto.status as DriverBusEntity["status"],
    };
  },

  toEntity(user: UserDTO, vehicle: BusResponseDTO | null): DriverEntity {
    return {
      id: user.id,
      prefectureId: user.prefecture.id,
      name: user.name,
      email: user.email,
      cpf: user.cpf,
      role: "DRIVER",
      completedTrips: user.completedTrips,
      trips: user.trips,
      score: user.score,
      prefecture: user.prefecture,
      active: user.active,
      status: user.status,
      bus: vehicle
        ? {
            id: vehicle.id,
            prefectureId: vehicle.prefectureId,
            capacity: vehicle.capacity,
            plate: vehicle.plate,
            status: vehicle.status as DriverBusEntity["status"],
          }
        : null,
    };
  },
};

export { driverMapper };
