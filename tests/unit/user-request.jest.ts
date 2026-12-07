import { describe, expect, it } from "@jest/globals";
import { httpClient } from "@/http/httpClient/httpClient";
import { UserRequest } from "@/http/request/userRequest";

describe("UserRequest.deleteAccount", () => {
  it("envia DELETE para desativação com Bearer e sem corpo", async () => {
    const accessToken = "token-de-teste";
    const deleteRequest = jest.spyOn(httpClient, "delete").mockResolvedValue(undefined);

    await UserRequest.deleteAccount(accessToken);

    expect(deleteRequest).toHaveBeenCalledWith("/auth/deactivate", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(deleteRequest).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.anything(),
    );

    deleteRequest.mockRestore();
  });

  it("propaga a falha do cliente HTTP", async () => {
    const error = new Error("conta não pode ser desativada");
    const deleteRequest = jest.spyOn(httpClient, "delete").mockRejectedValue(error);

    await expect(UserRequest.deleteAccount("token-de-teste")).rejects.toBe(error);

    deleteRequest.mockRestore();
  });
});
