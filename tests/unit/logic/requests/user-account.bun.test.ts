import { describe, expect, it } from "bun:test";
import { UserRequest } from "@/http/request/userRequest";
import { stubHttpClientMethod } from "./http-client-double";

describe("Desativação autenticada da conta", () => {
  it("envia DELETE para desativação com Bearer e sem corpo", async () => {
    const accessToken = "token-de-teste";
    const deleteRequest = stubHttpClientMethod("delete", () => Promise.resolve(undefined));

    try {
      await UserRequest.deleteAccount(accessToken);

      expect(deleteRequest.calls).toContainEqual([
        "/auth/deactivate",
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      ]);
    } finally {
      deleteRequest.restore();
    }
  });

  it("propaga a falha do cliente HTTP", async () => {
    const error = new Error("conta não pode ser desativada");
    const deleteRequest = stubHttpClientMethod("delete", () => Promise.reject(error));

    try {
      await expect(UserRequest.deleteAccount("token-de-teste")).rejects.toBe(error);
    } finally {
      deleteRequest.restore();
    }
  });
});

describe("Envio de avaliações de usuários", () => {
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
    const postRequest = stubHttpClientMethod("post", () => Promise.resolve(response));

    try {
      await expect(UserRequest.evaluateUser(accessToken, payload)).resolves.toEqual(response);

      expect(postRequest.calls).toContainEqual([
        "/feedbacks",
        payload,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      ]);
    } finally {
      postRequest.restore();
    }
  });

  it.each([
    ["receiverId vazio", { receiverId: "", feedback: "texto", note: 5 }],
    ["nota menor que um", { receiverId: "user-2", feedback: "texto", note: 0 }],
    ["nota fracionada", { receiverId: "user-2", feedback: "texto", note: 4.5 }],
    ["nota maior que cinco", { receiverId: "user-2", feedback: "texto", note: 6 }],
    ["texto longo", { receiverId: "user-2", feedback: "a".repeat(601), note: 5 }],
  ])("rejeita %s antes de chamar a API", async (_description, payload) => {
    const postRequest = stubHttpClientMethod("post", () => Promise.resolve(undefined));

    try {
      await expect(UserRequest.evaluateUser("token-de-teste", payload)).rejects.toThrow();
      expect(postRequest.calls).toHaveLength(0);
    } finally {
      postRequest.restore();
    }
  });
});
