import { describe, expect, it, jest } from "@jest/globals";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { SessionProvider } from "@/context/provider/sessionProvider";
import { STORAGE_KEYS, type StorageKey, StorageService } from "@/core/service/storageService";
import { notifySessionExpired } from "@/errors/sessionExpirationHandler";
import { useSession } from "@/hooks/useSession";

jest.mock("expo-router", () => ({
  router: { replace: jest.fn() },
}));

jest.mock("@/core/service/storageService", () => ({
  STORAGE_KEYS: {
    AUTH_TOKEN: "auth_token",
    FIRST_ACCESS: "first_access",
  },
  StorageService: {
    get: jest.fn(),
  },
}));

const getStorage = jest.mocked(StorageService.get);
const routerReplace = jest.mocked(router.replace);

function createWrapper() {
  return function SessionWrapper({ children }: { children: ReactNode }) {
    return <SessionProvider>{children}</SessionProvider>;
  };
}

describe("SessionProvider", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getStorage.mockImplementation(async <T,>(key: StorageKey) => {
      if (key === STORAGE_KEYS.AUTH_TOKEN) return "token-de-teste" as T;
      return false as T;
    });
  });

  it("restaura o token e o estado de primeiro acesso do storage", async () => {
    const { result } = await renderHook(() => useSession(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.session).toBe("token-de-teste");
    expect(result.current.firstAccess).toBe(false);
  });

  it("usa primeiro acesso quando o valor persistido está ausente", async () => {
    getStorage.mockResolvedValue(null);

    const { result } = await renderHook(() => useSession(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.session).toBeNull();
    expect(result.current.firstAccess).toBe(true);
  });

  it("limpa a sessão em memória e redireciona após expiração", async () => {
    const { result } = await renderHook(() => useSession(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await notifySessionExpired();
    });

    await waitFor(() => expect(result.current.session).toBeNull());
    expect(result.current.firstAccess).toBe(true);
    expect(routerReplace).toHaveBeenCalledWith("/(auth)/login");
  });
});
