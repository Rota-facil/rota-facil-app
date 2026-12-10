import { describe, expect, it, jest } from "@jest/globals";

jest.mock("expo-task-manager", () => ({
  isAvailableAsync: jest.fn(),
  isTaskRegisteredAsync: jest.fn(),
  unregisterTaskAsync: jest.fn(),
}));
jest.mock("expo-location", () => ({
  Accuracy: { High: 6 },
  ActivityType: { AutomotiveNavigation: 1 },
  getCurrentPositionAsync: jest.fn(),
  hasStartedLocationUpdatesAsync: jest.fn(),
  startLocationUpdatesAsync: jest.fn(),
  stopLocationUpdatesAsync: jest.fn(),
}));
jest.mock("@/core/service/locationPermissionService", () => ({
  LocationPermissionService: { getPermissionState: jest.fn() },
}));
jest.mock("@/core/mappers/userLocationMapper", () => ({
  userLocationMapper: { toEntity: jest.fn() },
}));

import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { userLocationMapper } from "@/core/mappers/userLocationMapper";
import { LocationPermissionService } from "@/core/service/locationPermissionService";
import { LocationTrackingService } from "@/core/service/locationTrackingService";

const mockTask = jest.mocked(TaskManager);
const mockLocation = jest.mocked(Location);
const mockPermission = jest.mocked(LocationPermissionService);
const mockMapper = jest.mocked(userLocationMapper);

describe("LocationTrackingService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockTask.isAvailableAsync.mockResolvedValue(true);
    mockTask.isTaskRegisteredAsync.mockResolvedValue(false);
    mockLocation.hasStartedLocationUpdatesAsync.mockResolvedValue(false);
    mockPermission.getPermissionState.mockResolvedValue({
      background: "granted",
      canAskBackground: true,
      canAskForeground: true,
      foreground: "granted",
      servicesEnabled: true,
    });
  });

  it("retorna estados de disponibilidade, registro e erro", async () => {
    mockTask.isAvailableAsync.mockResolvedValueOnce(false);
    expect(await LocationTrackingService.getStatus()).toEqual({
      isRegistered: false,
      status: "unavailable",
    });
    mockTask.isTaskRegisteredAsync.mockResolvedValue(true);
    expect(await LocationTrackingService.getStatus()).toEqual({
      isRegistered: true,
      status: "tracking",
    });
    mockTask.isAvailableAsync.mockRejectedValueOnce(new Error("native"));
    expect(await LocationTrackingService.getStatus()).toEqual({
      isRegistered: false,
      status: "error",
    });
  });

  it("inicia ou bloqueia o rastreamento conforme serviço, permissão e estado atual", async () => {
    mockTask.isAvailableAsync.mockResolvedValueOnce(false);
    expect(await LocationTrackingService.start()).toEqual({
      isRegistered: false,
      status: "unavailable",
    });
    mockTask.isTaskRegisteredAsync.mockResolvedValue(true);
    expect(await LocationTrackingService.start()).toEqual({
      isRegistered: true,
      status: "tracking",
    });
    mockTask.isTaskRegisteredAsync.mockResolvedValue(false);
    mockPermission.getPermissionState.mockResolvedValueOnce({
      background: "denied",
      canAskBackground: false,
      canAskForeground: false,
      foreground: "denied",
      servicesEnabled: true,
    });
    expect(await LocationTrackingService.start()).toEqual({
      isRegistered: false,
      status: "blocked",
    });
    mockPermission.getPermissionState.mockResolvedValueOnce({
      background: "granted",
      canAskBackground: true,
      canAskForeground: true,
      foreground: "granted",
      servicesEnabled: false,
    });
    expect(await LocationTrackingService.start()).toEqual({
      isRegistered: false,
      status: "unavailable",
    });
    expect(await LocationTrackingService.start()).toEqual({
      isRegistered: true,
      status: "tracking",
    });
    expect(mockLocation.startLocationUpdatesAsync).toHaveBeenCalled();
  });

  it("interrompe registro por cada mecanismo e obtém localização válida", async () => {
    expect(await LocationTrackingService.stop()).toEqual({ isRegistered: false, status: "idle" });
    mockLocation.hasStartedLocationUpdatesAsync.mockResolvedValue(true);
    await LocationTrackingService.stop();
    expect(mockLocation.stopLocationUpdatesAsync).toHaveBeenCalled();
    mockLocation.hasStartedLocationUpdatesAsync.mockResolvedValue(false);
    mockTask.isTaskRegisteredAsync.mockResolvedValue(true);
    await LocationTrackingService.stop();
    expect(mockTask.unregisterTaskAsync).toHaveBeenCalled();
    mockLocation.getCurrentPositionAsync.mockResolvedValue({
      coords: {
        accuracy: 1,
        altitude: 0,
        altitudeAccuracy: 1,
        heading: 0,
        latitude: -3.7,
        longitude: -38.5,
        speed: 0,
      },
      timestamp: 1,
    });
    mockMapper.toEntity.mockReturnValue({
      accuracy: 1,
      altitude: 0,
      heading: 0,
      latitude: -3.7,
      longitude: -38.5,
      speed: 0,
      timestamp: 1,
    });
    expect(await LocationTrackingService.getCurrentLocation()).toMatchObject({
      latitude: -3.7,
      longitude: -38.5,
      timestamp: 1,
    });
    mockMapper.toEntity.mockReturnValue(null);
    await expect(LocationTrackingService.getCurrentLocation()).rejects.toMatchObject({
      code: "UNKNOWN",
    });
  });
});
