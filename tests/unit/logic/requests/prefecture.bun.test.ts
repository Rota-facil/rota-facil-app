import { describe, expect, it } from "bun:test";
import { PrefectureRequest } from "@/http/request/prefectureRequest";
import { stubHttpClientMethod } from "./http-client-double";

describe("Troca autenticada de prefeitura", () => {
  it("usa PATCH no caminho alinhado e codifica o identificador", async () => {
    const accessToken = "token-de-teste";
    const patchRequest = stubHttpClientMethod("patch", () => Promise.resolve(undefined));

    try {
      await PrefectureRequest.changeUserPrefecture(accessToken, "prefecture/1");

      expect(patchRequest.calls).toContainEqual([
        "/users/prefecture%2F1/change",
        undefined,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      ]);
    } finally {
      patchRequest.restore();
    }
  });

  it("propaga a falha ao trocar a prefeitura", async () => {
    const error = new Error("prefeitura indisponível");
    const patchRequest = stubHttpClientMethod("patch", () => Promise.reject(error));

    try {
      await expect(
        PrefectureRequest.changeUserPrefecture("token-de-teste", "prefecture-1"),
      ).rejects.toBe(error);
    } finally {
      patchRequest.restore();
    }
  });
});
