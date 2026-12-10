import { SoftError } from "@/errors/errors";
import { normalizeAccessToken } from "./accessTokenService";
import { STORAGE_KEYS, StorageService } from "./storageService";

async function getRequiredAccessToken(): Promise<string> {
  const token = await StorageService.get<string>(STORAGE_KEYS.AUTH_TOKEN);

  if (!token) {
    throw new SoftError("Sessão expirada. Faça login novamente.");
  }

  const normalizedToken = normalizeAccessToken(token);

  if (normalizedToken !== token) {
    await StorageService.save<string>(STORAGE_KEYS.AUTH_TOKEN, normalizedToken);
  }

  return normalizedToken;
}

export { getRequiredAccessToken };
