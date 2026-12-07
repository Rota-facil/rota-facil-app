type DriverStatusDTO = "ON_ROUTE" | "AVAILABLE";
type DriverBusStatusDTO = "OPERATION" | "OUT_OF_OPERATION";

interface DriverBusResponseDTO {
  id: string;
  prefectureId: string;
  capacity: number;
  plate: string;
  status: DriverBusStatusDTO;
  vehicleType?: string;
  active?: boolean;
}

interface DriverResponseDTO {
  id: string;
  prefectureId: string;
  name: string;
  email: string;
  cpf: string;
  score: number;
  active: boolean;
  vehicle: DriverBusResponseDTO;
  completedTrips: number;
  trips: number;
  status: DriverStatusDTO;
  role: "DRIVER";
}

export type { DriverBusResponseDTO, DriverBusStatusDTO, DriverResponseDTO, DriverStatusDTO };
