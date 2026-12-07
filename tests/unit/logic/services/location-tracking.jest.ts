import { describe, expect, it, jest } from "@jest/globals";

jest.mock("expo-location", () => ({
  Accuracy: { High: 6 },
  ActivityType: { AutomotiveNavigation: 1 },
  getCurrentPositionAsync: jest.fn(),
}));

jest.mock("@/core/service/locationPermissionService", () => ({
  LocationPermissionService: {
    getPermissionState: jest.fn(),
  },
}));

jest.mock("expo-task-manager", () => ({
  isAvailableAsync: jest.fn(),
  isTaskRegisteredAsync: jest.fn(),
  unregisterTaskAsync: jest.fn(),
}));

import * as Location from "expo-location";
import { LocationPermissionService } from "@/core/service/locationPermissionService";
import { LocationTrackingService } from "@/core/service/locationTrackingService";

const getPermissionState = jest.mocked(LocationPermissionService.getPermissionState);
const getCurrentPositionAsync = jest.mocked(Location.getCurrentPositionAsync);

describe("Obtenção da localização atual para operações de viagem", () => {
  it("retorna coordenadas válidas quando a permissão e os serviços estão disponíveis", async () => {
    getPermissionState.mockResolvedValue({
      background: "granted",
      canAskBackground: false,
      canAskForeground: false,
      foreground: "granted",
      servicesEnabled: true,
    });
    getCurrentPositionAsync.mockResolvedValue({
      coords: {
        accuracy: 5,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        latitude: -3.7319,
        longitude: -38.5267,
        speed: null,
      },
      timestamp: 1_700_000_000_000,
    });

    await expect(LocationTrackingService.getCurrentLocation()).resolves.toEqual({
      accuracy: 5,
      altitude: null,
      heading: null,
      latitude: -3.7319,
      longitude: -38.5267,
      speed: null,
      timestamp: 1_700_000_000_000,
    });
  });

  it("recusa coordenadas inválidas antes do envio à API", async () => {
    getPermissionState.mockResolvedValue({
      background: "granted",
      canAskBackground: false,
      canAskForeground: false,
      foreground: "granted",
      servicesEnabled: true,
    });
    getCurrentPositionAsync.mockResolvedValue({
      coords: {
        accuracy: null,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        latitude: 91,
        longitude: -38.5267,
        speed: null,
      },
      timestamp: 1_700_000_000_000,
    });

    await expect(LocationTrackingService.getCurrentLocation()).rejects.toMatchObject({
      code: "UNKNOWN",
    });
  });
});
