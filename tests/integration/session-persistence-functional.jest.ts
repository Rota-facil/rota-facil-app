import { beforeEach, describe, expect, it, jest } from "@jest/globals";

const mockSecureValues = new Map<string, string>();
const mockAsyncValues = new Map<string, string>();

jest.mock("expo-secure-store", () => ({
  deleteItemAsync: jest.fn(async (key: string) => {
    mockSecureValues.delete(key);
  }),
  getItemAsync: jest.fn(async (key: string) => mockSecureValues.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockSecureValues.set(key, value);
  }),
}));

jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (key: string) => mockAsyncValues.get(key) ?? null),
    multiRemove: jest.fn(async (keys: string[]) => {
      for (const key of keys) mockAsyncValues.delete(key);
    }),
    removeItem: jest.fn(async (key: string) => {
      mockAsyncValues.delete(key);
    }),
    setItem: jest.fn(async (key: string, value: string) => {
      mockAsyncValues.set(key, value);
    }),
  },
}));

import { STORAGE_KEYS, StorageService } from "@/core/service/storageService";

describe("Persistência funcional de sessão", () => {
  beforeEach(() => {
    mockSecureValues.clear();
    mockAsyncValues.clear();
  });

  it("CT-031 — restaura token seguro e estado de primeiro acesso", async () => {
    await StorageService.save(STORAGE_KEYS.AUTH_TOKEN, "integration-token");
    await StorageService.save(STORAGE_KEYS.FIRST_ACCESS, false);

    await expect(StorageService.get(STORAGE_KEYS.AUTH_TOKEN)).resolves.toBe("integration-token");
    await expect(StorageService.get(STORAGE_KEYS.FIRST_ACCESS)).resolves.toBe(false);
  });

  it("limpa token seguro e dados simples ao encerrar a sessão", async () => {
    await StorageService.save(STORAGE_KEYS.AUTH_TOKEN, "integration-token");
    await StorageService.save(STORAGE_KEYS.LAST_ACCESSED_TRIP_ID, "trip-a");

    await StorageService.clear();

    await expect(StorageService.get(STORAGE_KEYS.AUTH_TOKEN)).resolves.toBeNull();
    await expect(StorageService.get(STORAGE_KEYS.LAST_ACCESSED_TRIP_ID)).resolves.toBeNull();
  });
});
