import { describe, expect, it, jest } from "@jest/globals";
import { getRequiredAccessToken } from "@/core/service/sessionTokenService";
import { STORAGE_KEYS, StorageService } from "@/core/service/storageService";
import { HttpClientError, SoftError } from "@/errors/errors";

jest.mock("@/core/service/storageService", () => ({
  STORAGE_KEYS: { AUTH_TOKEN: "auth_token" },
  StorageService: {
    get: jest.fn(),
    save: jest.fn(),
  },
}));

const getStorage = jest.mocked(StorageService.get);
const saveStorage = jest.mocked(StorageService.save);

describe("Token obrigatório da sessão", () => {
  it("rejeita a ausência de token com erro acionável", async () => {
    getStorage.mockResolvedValue(null);

    await expect(getRequiredAccessToken()).rejects.toBeInstanceOf(SoftError);
    expect(getStorage).toHaveBeenCalledWith(STORAGE_KEYS.AUTH_TOKEN);
    expect(saveStorage).not.toHaveBeenCalled();
  });

  it("normaliza e persiste um token armazenado com Bearer", async () => {
    getStorage.mockResolvedValue("Bearer token-de-teste");
    saveStorage.mockResolvedValue(undefined);

    await expect(getRequiredAccessToken()).resolves.toBe("token-de-teste");
    expect(saveStorage).toHaveBeenCalledWith(STORAGE_KEYS.AUTH_TOKEN, "token-de-teste");
  });

  it("não grava novamente um token já normalizado", async () => {
    getStorage.mockResolvedValue("token-de-teste");

    await expect(getRequiredAccessToken()).resolves.toBe("token-de-teste");
    expect(saveStorage).not.toHaveBeenCalled();
  });

  it("propaga token armazenado que não pode ser normalizado", async () => {
    getStorage.mockResolvedValue("Bearer   ");

    await expect(getRequiredAccessToken()).rejects.toBeInstanceOf(HttpClientError);
    expect(saveStorage).not.toHaveBeenCalled();
  });
});
