import { describe, expect, it } from "@jest/globals";
import { httpClient } from "@/http/httpClient/httpClient";
import { AuthRequest } from "@/http/request/authRequest";

describe("AuthRequest.logout", () => {
  it("envia DELETE com Bearer e sem corpo", async () => {
    const accessToken = "token-de-teste";
    const deleteRequest = jest.spyOn(httpClient, "delete").mockResolvedValue(undefined);

    await AuthRequest.logout(accessToken);

    expect(deleteRequest).toHaveBeenCalledWith("/auth/logout", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(deleteRequest).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.anything(),
    );

    deleteRequest.mockRestore();
  });
});
