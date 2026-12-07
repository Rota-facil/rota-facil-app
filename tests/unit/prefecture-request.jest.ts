import { describe, expect, it } from "@jest/globals";
import { httpClient } from "@/http/httpClient/httpClient";
import { PrefectureRequest } from "@/http/request/prefectureRequest";

describe("PrefectureRequest.changeUserPrefecture", () => {
  it("usa PATCH no caminho alinhado e codifica o identificador", async () => {
    const accessToken = "token-de-teste";
    const patchRequest = jest.spyOn(httpClient, "patch").mockResolvedValue(undefined);

    await PrefectureRequest.changeUserPrefecture(accessToken, "prefecture/1");

    expect(patchRequest).toHaveBeenCalledWith("/users/prefecture%2F1/change", undefined, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    patchRequest.mockRestore();
  });

  it("propaga a falha ao trocar a prefeitura", async () => {
    const error = new Error("prefeitura indisponível");
    const patchRequest = jest.spyOn(httpClient, "patch").mockRejectedValue(error);

    await expect(
      PrefectureRequest.changeUserPrefecture("token-de-teste", "prefecture-1"),
    ).rejects.toBe(error);

    patchRequest.mockRestore();
  });
});
