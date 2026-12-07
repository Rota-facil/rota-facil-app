import { HttpClientError } from "@/errors/errors";

/**
 * Keeps the token stored by the app in the same format expected by the
 * Authorization header: the raw token, without a Bearer prefix.
 */
function normalizeAccessToken(token: string): string {
  let normalizedToken = token.trim();

  if (
    normalizedToken.length >= 2 &&
    ((normalizedToken.startsWith('"') && normalizedToken.endsWith('"')) ||
      (normalizedToken.startsWith("'") && normalizedToken.endsWith("'")))
  ) {
    normalizedToken = normalizedToken.slice(1, -1).trim();
  }

  normalizedToken = normalizedToken.replace(/^Bearer(?:\s+|$)/i, "").trim();

  if (!normalizedToken) {
    throw new HttpClientError("O servidor não retornou um token de acesso válido.");
  }

  return normalizedToken;
}

export { normalizeAccessToken };
