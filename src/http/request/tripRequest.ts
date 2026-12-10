import type {
  CancelTripRequestDTO,
  JoinUserInTripRequestDTO,
  ProcessTripPositionParamsDTO,
  SimpleTripUserResponseDTO,
  TripListParamsDTO,
  TripPageResponseDTO,
  TripResponseDTO,
  TripUserResponseDTO,
  VehicleCoordinateRequestDTO,
} from "../dto/tripDTO";
import { httpClient } from "../httpClient/httpClient";

function buildTripListPath(path: string, params?: TripListParamsDTO): string {
  if (!params) {
    return path;
  }

  const queryParams = [
    params.page === undefined ? null : `page=${encodeURIComponent(params.page)}`,
    params.size === undefined ? null : `size=${encodeURIComponent(params.size)}`,
    ...(params.sort ?? []).map((sort) => `sort=${encodeURIComponent(sort)}`),
  ].filter((param) => param !== null);

  if (queryParams.length === 0) {
    return path;
  }

  return `${path}?${queryParams.join("&")}`;
}

function buildProcessTripPath(params: ProcessTripPositionParamsDTO): string {
  const queryParams = new URLSearchParams({
    latitude: String(params.latitude),
    longitude: String(params.longitude),
  });

  return `/trips/${encodeURIComponent(params.tripId)}/process?${queryParams.toString()}`;
}

const TripRequest = {
  async joinTrip(
    accessToken: string,
    tripId: string,
    payload: JoinUserInTripRequestDTO,
  ): Promise<TripUserResponseDTO> {
    return httpClient.post<TripUserResponseDTO>(`/trips/${tripId}/join`, payload, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },

  async exitTrip(accessToken: string, tripId: string): Promise<void> {
    return httpClient.post<void>(`/trips/${tripId}/exit`, undefined, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },

  async checkInTrip(
    accessToken: string,
    tripId: string,
    payload: VehicleCoordinateRequestDTO,
  ): Promise<void> {
    return httpClient.post<void>(`/trips/${encodeURIComponent(tripId)}/checkin`, payload, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },

  async getTrips(accessToken: string, params?: TripListParamsDTO): Promise<TripPageResponseDTO> {
    return httpClient.get<TripPageResponseDTO>(buildTripListPath("/trips/today", params), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },

  async getMyTrips(accessToken: string): Promise<TripResponseDTO[]> {
    return httpClient.get<TripResponseDTO[]>("/trips/my-today", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },

  async getTrip(accessToken: string, tripId: string): Promise<TripResponseDTO> {
    return httpClient.get<TripResponseDTO>(`/trips/${tripId}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },

  async processTripPosition(
    accessToken: string,
    params: ProcessTripPositionParamsDTO,
  ): Promise<void> {
    return httpClient.post<void>(buildProcessTripPath(params), undefined, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },

  async initTrip(
    accessToken: string,
    tripId: string,
    payload: VehicleCoordinateRequestDTO,
  ): Promise<TripResponseDTO> {
    return httpClient.post<TripResponseDTO>(`/trips/${tripId}/init`, payload, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },

  async initTripReturn(accessToken: string, tripId: string): Promise<TripResponseDTO> {
    return httpClient.post<TripResponseDTO>(
      `/trips/${encodeURIComponent(tripId)}/return`,
      undefined,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
  },

  async cancelTrip(
    accessToken: string,
    tripId: string,
    payload: CancelTripRequestDTO,
  ): Promise<TripResponseDTO> {
    return httpClient.post<TripResponseDTO>(`/trips/${tripId}/cancel`, payload, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },

  async getTripStudents(accessToken: string, tripId: string): Promise<SimpleTripUserResponseDTO[]> {
    return httpClient.get<SimpleTripUserResponseDTO[]>(`/trips/${tripId}/students`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },
};

export { TripRequest };
