import { describe, expect, it } from "bun:test";
import { DocumentRequest } from "@/http/request/documentRequest";
import { stubHttpClientMethod } from "./http-client-double";

const accessToken = "access-token";
const file = {
  uri: "file:///documento.pdf",
  name: "documento.pdf",
  type: "application/pdf",
  size: 1024,
};

class CapturedFormData {
  private readonly values = new Map<string, unknown>();

  append(name: string, value: unknown): void {
    this.values.set(name, value);
  }

  get(name: string): unknown {
    return this.values.get(name);
  }
}

describe("Requests de documentos do usuário autenticado", () => {
  it("busca o certificado próprio com Bearer", async () => {
    const response = { id: "document-1" };
    const http = stubHttpClientMethod("get", async () => response);

    try {
      await expect(DocumentRequest.fetchMyEnrollmentCertificate(accessToken)).resolves.toBe(
        response,
      );
      expect(http.calls).toEqual([
        [
          "/documents/enrollment-certificate",
          { headers: { Authorization: `Bearer ${accessToken}` } },
        ],
      ]);
    } finally {
      http.restore();
    }
  });

  it("envia o certificado próprio como multipart com o campo file", async () => {
    const response = { id: "document-1" };
    const http = stubHttpClientMethod("postFormData", async () => response);
    const originalFormData = globalThis.FormData;
    globalThis.FormData = CapturedFormData as unknown as typeof FormData;

    try {
      await expect(DocumentRequest.uploadEnrollmentCertificate(accessToken, file)).resolves.toBe(
        response,
      );

      const [path, formData, init] = http.calls[0] ?? [];
      expect(path).toBe("/documents/enrollment-certificate");
      expect((formData as CapturedFormData).get("file")).toEqual({
        uri: file.uri,
        name: file.name,
        type: file.type,
      });
      expect(init).toEqual({ headers: { Authorization: `Bearer ${accessToken}` } });
    } finally {
      globalThis.FormData = originalFormData;
      http.restore();
    }
  });

  it("busca a CNH própria com Bearer", async () => {
    const response = { id: "document-2" };
    const http = stubHttpClientMethod("get", async () => response);

    try {
      await expect(DocumentRequest.fetchMyCnh(accessToken)).resolves.toBe(response);
      expect(http.calls).toEqual([
        ["/documents/cnh", { headers: { Authorization: `Bearer ${accessToken}` } }],
      ]);
    } finally {
      http.restore();
    }
  });

  it("envia a CNH própria como multipart com o campo file", async () => {
    const response = { id: "document-2" };
    const http = stubHttpClientMethod("postFormData", async () => response);
    const originalFormData = globalThis.FormData;
    globalThis.FormData = CapturedFormData as unknown as typeof FormData;

    try {
      await expect(DocumentRequest.uploadCnh(accessToken, file)).resolves.toBe(response);

      const [path, formData, init] = http.calls[0] ?? [];
      expect(path).toBe("/documents/cnh");
      expect((formData as CapturedFormData).get("file")).toEqual({
        uri: file.uri,
        name: file.name,
        type: file.type,
      });
      expect(init).toEqual({ headers: { Authorization: `Bearer ${accessToken}` } });
    } finally {
      globalThis.FormData = originalFormData;
      http.restore();
    }
  });
});
