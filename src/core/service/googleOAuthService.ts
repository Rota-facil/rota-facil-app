import { SoftError } from "@/errors/errors";

type GoogleLoginResult =
  | {
      readonly type: "authenticated";
      readonly accessToken: string;
    }
  | {
      readonly type: "registrationRequired";
      readonly pendingToken: string;
    }
  | {
      readonly type: "cancelled";
    };

const GOOGLE_OAUTH_CALLBACK_SCHEME = "rotafacil:";
const GOOGLE_OAUTH_CALLBACK_HOST = "auth";
const GOOGLE_OAUTH_AUTHENTICATED_PATH = "/oauth2/callback";
const GOOGLE_OAUTH_REGISTRATION_REQUIRED_PATH = "/complete-login";
const GOOGLE_OAUTH_ROOT_PATH = "/";

function normalizeGoogleOAuthRedirectPath(path: string): string {
  try {
    const parsedUrl = new URL(path, "rotafacil://fallback");
    const isCallbackHost = parsedUrl.hostname === GOOGLE_OAUTH_CALLBACK_HOST;
    const normalizedPath = parsedUrl.pathname.replace(/\/$/, "") || GOOGLE_OAUTH_ROOT_PATH;
    const isCallbackPath =
      normalizedPath === GOOGLE_OAUTH_AUTHENTICATED_PATH ||
      normalizedPath === GOOGLE_OAUTH_REGISTRATION_REQUIRED_PATH;

    if (isCallbackHost && isCallbackPath) {
      return `${normalizedPath}${parsedUrl.search}${parsedUrl.hash}`;
    }
  } catch {
    // Native intent must preserve unknown links instead of interrupting app startup.
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const callbackPrefixes = [
    `/${GOOGLE_OAUTH_CALLBACK_HOST}${GOOGLE_OAUTH_AUTHENTICATED_PATH}`,
    `/${GOOGLE_OAUTH_CALLBACK_HOST}${GOOGLE_OAUTH_REGISTRATION_REQUIRED_PATH}`,
  ] as const;

  for (const callbackPrefix of callbackPrefixes) {
    if (normalizedPath === callbackPrefix || normalizedPath.startsWith(`${callbackPrefix}?`)) {
      return normalizedPath.slice(`/${GOOGLE_OAUTH_CALLBACK_HOST}`.length);
    }
  }

  return path;
}

function buildGoogleOAuthCallbackUrl(token: string): string {
  const url = new URL(`rotafacil://auth${GOOGLE_OAUTH_AUTHENTICATED_PATH}`);
  url.searchParams.set("token", token);

  return url.toString();
}

function parseGoogleOAuthCallback(callbackUrl: string): GoogleLoginResult {
  let url: URL;

  try {
    url = new URL(callbackUrl);
  } catch {
    throw new SoftError("Retorno do login Google inválido.");
  }

  if (url.protocol !== GOOGLE_OAUTH_CALLBACK_SCHEME) {
    throw new SoftError("Retorno do login Google possui protocolo inválido.");
  }

  if (url.hostname !== GOOGLE_OAUTH_CALLBACK_HOST) {
    throw new SoftError("Retorno do login Google possui origem inválida.");
  }

  const token = url.searchParams.get("token")?.trim();

  if (!token) {
    throw new SoftError("Retorno do login Google não informou o token.");
  }

  const normalizedPath = url.pathname.replace(/\/$/, "") || GOOGLE_OAUTH_ROOT_PATH;

  if (
    normalizedPath === GOOGLE_OAUTH_ROOT_PATH ||
    normalizedPath === GOOGLE_OAUTH_AUTHENTICATED_PATH
  ) {
    return {
      type: "authenticated",
      accessToken: token,
    };
  }

  if (normalizedPath === GOOGLE_OAUTH_REGISTRATION_REQUIRED_PATH) {
    return {
      type: "registrationRequired",
      pendingToken: token,
    };
  }

  throw new SoftError("Retorno do login Google possui caminho inválido.");
}

export type { GoogleLoginResult };
export { buildGoogleOAuthCallbackUrl, normalizeGoogleOAuthRedirectPath, parseGoogleOAuthCallback };
