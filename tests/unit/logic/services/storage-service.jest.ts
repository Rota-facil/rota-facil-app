import { describe, expect, it, jest } from "@jest/globals";

jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(),
  multiRemove: jest.fn(),
  removeItem: jest.fn(),
  setItem: jest.fn(),
}));
jest.mock("expo-secure-store", () => ({
  deleteItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
}));

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { STORAGE_KEYS, StorageService } from "@/core/service/storageService";

const asyncStorage = jest.mocked(AsyncStorage);
const secureStore = jest.mocked(SecureStore);

describe("StorageService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    asyncStorage.setItem.mockResolvedValue(undefined);
    asyncStorage.getItem.mockResolvedValue(null);
    asyncStorage.removeItem.mockResolvedValue(undefined);
    asyncStorage.multiRemove.mockResolvedValue(undefined);
    secureStore.setItemAsync.mockResolvedValue(undefined);
    secureStore.getItemAsync.mockResolvedValue(null);
    secureStore.deleteItemAsync.mockResolvedValue(undefined);
  });

  it("persiste, recupera, remove e limpa dados seguros e simples", async () => {
    await StorageService.save(STORAGE_KEYS.AUTH_TOKEN, "token");
    await StorageService.save(STORAGE_KEYS.FIRST_ACCESS, false);
    secureStore.getItemAsync.mockResolvedValueOnce(JSON.stringify("token"));
    asyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(false));
    await expect(StorageService.get(STORAGE_KEYS.AUTH_TOKEN)).resolves.toBe("token");
    await expect(StorageService.get(STORAGE_KEYS.FIRST_ACCESS)).resolves.toBe(false);
    await StorageService.remove(STORAGE_KEYS.AUTH_TOKEN);
    await StorageService.remove(STORAGE_KEYS.FIRST_ACCESS);
    await StorageService.clear();
    expect(secureStore.deleteItemAsync).toHaveBeenCalled();
    expect(asyncStorage.multiRemove).toHaveBeenCalled();
  });

  it("converte falhas de leitura, escrita, remoção e limpeza", async () => {
    secureStore.setItemAsync.mockRejectedValueOnce(new Error("write"));
    await expect(StorageService.save(STORAGE_KEYS.AUTH_TOKEN, "token")).rejects.toThrow("salvar");
    asyncStorage.getItem.mockRejectedValueOnce(new Error("read"));
    await expect(StorageService.get(STORAGE_KEYS.FIRST_ACCESS)).rejects.toThrow("recuperar");
    secureStore.deleteItemAsync.mockRejectedValueOnce(new Error("remove"));
    await expect(StorageService.remove(STORAGE_KEYS.AUTH_TOKEN)).rejects.toThrow("remover");
    asyncStorage.multiRemove.mockRejectedValueOnce(new Error("clear"));
    await expect(StorageService.clear()).rejects.toThrow("limpar");
  });
});
