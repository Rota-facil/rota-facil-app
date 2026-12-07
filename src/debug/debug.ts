type DebugDetails = Record<string, unknown>;

function writeDebug(event: string, details?: DebugDetails): void {
  console.log("[RotaFacil][debug]", event, details ?? {});
}

function getBodyDetails(body: unknown): DebugDetails {
  if (body === undefined) return { hasBody: false };
  if (typeof body === "string") {
    return { hasBody: true, bodyType: "string", bodyLength: body.length };
  }
  return { hasBody: true, bodyType: typeof body };
}

const debug = {
  log(event: string, details?: DebugDetails): void {
    writeDebug(event, details);
  },
  http: {
    request(
      method: string,
      path: string,
      url: string,
      headers?: HeadersInit,
      body?: unknown,
    ): void {
      writeDebug("http.request", {
        method,
        path,
        url,
        hasAuthorization: Boolean(headers && new Headers(headers).has("authorization")),
        ...getBodyDetails(body),
      });
    },
    response(
      method: string,
      path: string,
      response: { status: number; ok: boolean; headers: Headers },
    ): void {
      writeDebug("http.response", {
        method,
        path,
        status: response.status,
        ok: response.ok,
        contentType: response.headers.get("content-type"),
        wwwAuthenticate: response.headers.get("www-authenticate"),
        requestId: response.headers.get("x-request-id"),
      });
    },
    networkError(method: string, path: string): void {
      writeDebug("http.network_error", { method, path });
    },
  },
};

export { debug };
