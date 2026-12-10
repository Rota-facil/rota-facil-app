import { describe, expect, it } from "bun:test";
import { ProfileImageRequest } from "@/http/request/profileImageRequest";
import { stubHttpClientMethod } from "./http-client-double";

const accessToken = "access-token";
const file = {
  uri: "file:///perfil.jpg",
  name: "perfil.jpg",
  type: "image/jpeg",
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

describe("Requests da foto do usuário autenticado", () => {
  it("busca a própria foto com Bearer", async () => {
    const response = { id: "image-1" };
    const http = stubHttpClientMethod("get", async () => response);

    try {
      await expect(ProfileImageRequest.getMine(accessToken)).resolves.toBe(response);
      expect(http.calls).toEqual([
        ["/files/users/profile-pic", { headers: { Authorization: `Bearer ${accessToken}` } }],
      ]);
    } finally {
      http.restore();
    }
  });

  it("envia a própria foto como multipart sem definir Content-Type", async () => {
    const response = { id: "image-1" };
    const http = stubHttpClientMethod("postFormData", async () => response);
    const originalFormData = globalThis.FormData;
    globalThis.FormData = CapturedFormData as unknown as typeof FormData;

    try {
      await expect(ProfileImageRequest.uploadMine(accessToken, file)).resolves.toBe(response);
      const [path, formData, init] = http.calls[0] ?? [];

      expect(path).toBe("/files/users/profile-pic");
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
