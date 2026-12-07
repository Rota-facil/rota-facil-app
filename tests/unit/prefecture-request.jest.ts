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
});
