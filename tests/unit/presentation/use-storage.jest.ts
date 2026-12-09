import { describe, expect, it, jest } from "@jest/globals";
import { renderHook, waitFor } from "@testing-library/react-native";
import { STORAGE_KEYS, type StorageKey, StorageService } from "@/core/service/storageService";
import { StorageError } from "@/errors/errors";
import { useStorage } from "@/hooks/useStorage";

jest.mock("@/core/service/storageService", () => ({
  STORAGE_KEYS: {
    AUTH_TOKEN: "auth-token",
    FIRST_ACCESS: "first-access",
  },
  StorageService: { get: jest.fn() },
}));

const mockedStorage = jest.mocked(StorageService);

describe("useStorage", () => {
  beforeEach(() => jest.clearAllMocks());

  it("carrega o estado persistido sem expor o token no comportamento da tela", async () => {
    mockedStorage.get.mockImplementation(async <T>(key: StorageKey) => {
      if (key === STORAGE_KEYS.FIRST_ACCESS) {
        return false as T;
      }

      return null;
    });
    const { result } = await renderHook(() => useStorage());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.token).toBeNull();
    expect(result.current.firstAccess).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("normaliza falhas do storage para StorageError", async () => {
    mockedStorage.get.mockRejectedValue(new Error("storage indisponível"));
    const { result } = await renderHook(() => useStorage());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.error).toBeInstanceOf(StorageError);
    expect(result.current.error?.message).toContain("storage indisponível");
  });
});
