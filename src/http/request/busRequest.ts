import type { BusResponseDTO } from "../dto/busDTO";
import { httpClient } from "../httpClient/httpClient";

const BusRequest = {
  async getBus(accessToken: string, busId: string): Promise<BusResponseDTO> {
    return httpClient.get<BusResponseDTO>(`/vehicles/${encodeURIComponent(busId)}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },

  async getBusByDriver(accessToken: string, driverId: string): Promise<BusResponseDTO> {
    return httpClient.get<BusResponseDTO>(`/vehicles/drivers/${encodeURIComponent(driverId)}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },
};

export { BusRequest };
