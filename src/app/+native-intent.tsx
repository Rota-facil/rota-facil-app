import { normalizeGoogleOAuthRedirectPath } from "@/core/service/googleOAuthService";

type RedirectSystemPathEvent = {
  readonly path: string;
  readonly initial: boolean;
};

function redirectSystemPath({ path }: RedirectSystemPathEvent): string {
  return normalizeGoogleOAuthRedirectPath(path);
}

export { redirectSystemPath };
