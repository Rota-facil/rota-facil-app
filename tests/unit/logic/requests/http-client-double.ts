import { httpClient } from "@/http/httpClient/httpClient";

type HttpClientMethod = "delete" | "get" | "patch" | "post" | "postFormData";

interface HttpClientDouble {
  readonly calls: unknown[][];
  restore(): void;
}

function stubHttpClientMethod(
  method: HttpClientMethod,
  implementation: () => Promise<unknown>,
): HttpClientDouble {
  const original = httpClient[method];
  const calls: unknown[][] = [];

  (httpClient as unknown as Record<HttpClientMethod, unknown>)[method] = (...args: unknown[]) => {
    calls.push(args);
    return implementation();
  };

  return {
    calls,
    restore: () => {
      (httpClient as unknown as Record<HttpClientMethod, unknown>)[method] = original;
    },
  };
}

export { stubHttpClientMethod };
