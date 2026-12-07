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

describe("UserRequest.evaluateUser", () => {
  it("envia a avaliação completa para /feedbacks", async () => {
    const accessToken = "token-de-teste";
    const payload = {
      receiverId: "user-2",
      feedback: "Ótimo motorista",
      note: 5,
    };
    const response = {
      senderEmail: "sender@example.com",
      receiverEmail: "receiver@example.com",
      note: 5,
      feedback: payload.feedback,
      createdAt: "2026-12-07T10:00:00Z",
    };
    const postRequest = jest.spyOn(httpClient, "post").mockResolvedValue(response);

    await expect(UserRequest.evaluateUser(accessToken, payload)).resolves.toEqual(response);

    expect(postRequest).toHaveBeenCalledWith("/feedbacks", payload, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    postRequest.mockRestore();
  });

  it.each([
    ["receiverId vazio", { receiverId: "", feedback: "texto", note: 5 }],
    ["nota menor que um", { receiverId: "user-2", feedback: "texto", note: 0 }],
    ["nota fracionada", { receiverId: "user-2", feedback: "texto", note: 4.5 }],
    ["nota maior que cinco", { receiverId: "user-2", feedback: "texto", note: 6 }],
    ["texto longo", { receiverId: "user-2", feedback: "a".repeat(601), note: 5 }],
  ])("rejeita %s antes de chamar a API", async (_description, payload) => {
    const postRequest = jest.spyOn(httpClient, "post");

    await expect(UserRequest.evaluateUser("token-de-teste", payload)).rejects.toThrow();
    expect(postRequest).not.toHaveBeenCalled();

    postRequest.mockRestore();
  });
});
