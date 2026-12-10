import { describe, expect, it, jest } from "@jest/globals";
import * as Location from "expo-location";
import { LocationPermissionService } from "@/core/service/locationPermissionService";
import { LocationTrackingError } from "@/errors/errors";

jest.mock("expo-location", () => ({
  PermissionStatus: { UNDETERMINED: "undetermined" },
  getForegroundPermissionsAsync: jest.fn(),
  getBackgroundPermissionsAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  requestBackgroundPermissionsAsync: jest.fn(),
}));

const mockedLocation = jest.mocked(Location);

function permission(
  granted: boolean,
  canAskAgain: boolean,
  status: "granted" | "denied" | "undetermined",
) {
  return { granted, canAskAgain, status } as never;
}

describe("LocationPermissionService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedLocation.getForegroundPermissionsAsync.mockResolvedValue(
      permission(true, true, "granted"),
    );
    mockedLocation.getBackgroundPermissionsAsync.mockResolvedValue(
      permission(true, true, "granted"),
    );
    mockedLocation.hasServicesEnabledAsync.mockResolvedValue(true);
  });

  it("converte o estado de permissões e serviços", async () => {
    mockedLocation.getForegroundPermissionsAsync.mockResolvedValue(
      permission(false, false, "denied"),
    );
    mockedLocation.getBackgroundPermissionsAsync.mockResolvedValue(
      permission(false, true, "undetermined"),
    );
    mockedLocation.hasServicesEnabledAsync.mockResolvedValue(false);

    await expect(LocationPermissionService.getPermissionState()).resolves.toEqual({
      background: "undetermined",
      canAskBackground: true,
      canAskForeground: false,
      foreground: "blocked",
      servicesEnabled: false,
    });
  });

  it("não solicita background antes da permissão foreground", async () => {
    mockedLocation.getForegroundPermissionsAsync.mockResolvedValue(
      permission(false, true, "denied"),
    );

    await expect(LocationPermissionService.requestBackgroundPermission()).rejects.toBeInstanceOf(
      LocationTrackingError,
    );
    expect(mockedLocation.requestBackgroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it("solicita as permissões necessárias para iniciar uma viagem", async () => {
    mockedLocation.getForegroundPermissionsAsync
      .mockResolvedValueOnce(permission(false, true, "undetermined"))
      .mockResolvedValue(permission(true, true, "granted"));
    mockedLocation.getBackgroundPermissionsAsync
      .mockResolvedValueOnce(permission(false, true, "undetermined"))
      .mockResolvedValueOnce(permission(false, true, "undetermined"))
      .mockResolvedValue(permission(true, true, "granted"));
    mockedLocation.requestForegroundPermissionsAsync.mockResolvedValue(
      permission(true, true, "granted"),
    );
    mockedLocation.requestBackgroundPermissionsAsync.mockResolvedValue(
      permission(true, true, "granted"),
    );

    await expect(LocationPermissionService.requestTripStartPermission()).resolves.toMatchObject({
      foreground: "granted",
      background: "granted",
    });
    expect(mockedLocation.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(mockedLocation.requestBackgroundPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it("retorna diretamente quando os serviços de localização estão desativados", async () => {
    mockedLocation.hasServicesEnabledAsync.mockResolvedValue(false);

    await expect(LocationPermissionService.requestTripStartPermission()).resolves.toMatchObject({
      servicesEnabled: false,
    });
    expect(mockedLocation.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
    await expect(LocationPermissionService.hasServicesEnabled()).resolves.toBe(false);
  });
});
