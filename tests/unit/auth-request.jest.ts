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

  it("propaga a falha do cliente HTTP", async () => {
    const error = new Error("falha de rede");
    const deleteRequest = jest.spyOn(httpClient, "delete").mockRejectedValue(error);

    await expect(AuthRequest.logout("token-de-teste")).rejects.toBe(error);

    deleteRequest.mockRestore();
  });
});

describe("AuthRequest.completeGoogleRegistration", () => {
  it("envia o payload e codifica o pendingToken no endpoint alinhado", async () => {
    const postRequest = jest
      .spyOn(httpClient, "post")
      .mockResolvedValue({ accessToken: "access-token" });
    const payload = { cpf: "12345678901", prefectureId: "prefecture-1" };

    await AuthRequest.completeGoogleRegistration("pending token/1", payload);

    expect(postRequest).toHaveBeenCalledWith(
      "/auth/complete/google?pendingToken=pending%20token%2F1",
      payload,
    );

    postRequest.mockRestore();
  });

  it("propaga a falha ao concluir o cadastro", async () => {
    const error = new Error("cadastro inválido");
    const postRequest = jest.spyOn(httpClient, "post").mockRejectedValue(error);

    await expect(
      AuthRequest.completeGoogleRegistration("pending-token", {
        cpf: "12345678901",
        prefectureId: "prefecture-1",
      }),
    ).rejects.toBe(error);

    postRequest.mockRestore();
  });
});
