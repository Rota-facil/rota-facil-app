import { describe, expect, it } from "bun:test";
import { config } from "@/http/httpClient/config";
import { AuthRequest } from "@/http/request/authRequest";
import { stubHttpClientMethod } from "./http-client-double";

describe("Logout autenticado", () => {
  it("envia DELETE com Bearer e sem corpo", async () => {
    const accessToken = "token-de-teste";
    const deleteRequest = stubHttpClientMethod("delete", () => Promise.resolve(undefined));

    try {
      await AuthRequest.logout(accessToken);

      expect(deleteRequest.calls).toContainEqual([
        "/auth/logout",
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      ]);
    } finally {
      deleteRequest.restore();
    }
  });

  it("propaga a falha do cliente HTTP", async () => {
    const error = new Error("falha de rede");
    const deleteRequest = stubHttpClientMethod("delete", () => Promise.reject(error));

    try {
      await expect(AuthRequest.logout("token-de-teste")).rejects.toBe(error);
    } finally {
      deleteRequest.restore();
    }
  });
});

describe("Login Google do estudante", () => {
  it("usa a rota OAuth2 pública do backend", () => {
    expect(AuthRequest.getGoogleStudentAuthUrl()).toBe(
      `${config.apiBaseUrl ?? ""}/oauth2/authorization/google-student`,
    );
  });
});

describe("Conclusão do cadastro Google", () => {
  it("envia o payload e codifica o pendingToken no endpoint alinhado", async () => {
    const postRequest = stubHttpClientMethod("post", () =>
      Promise.resolve({
        accessToken: "access-token",
      }),
    );
    const payload = { cpf: "12345678901", prefectureId: "prefecture-1" };

    try {
      await AuthRequest.completeGoogleRegistration("pending token/1", payload);

      expect(postRequest.calls).toContainEqual([
        "/auth/complete/google?pendingToken=pending%20token%2F1",
        payload,
      ]);
    } finally {
      postRequest.restore();
    }
  });

  it("propaga a falha ao concluir o cadastro", async () => {
    const error = new Error("cadastro inválido");
    const postRequest = stubHttpClientMethod("post", () => Promise.reject(error));

    try {
      await expect(
        AuthRequest.completeGoogleRegistration("pending-token", {
          cpf: "12345678901",
          prefectureId: "prefecture-1",
        }),
      ).rejects.toBe(error);
    } finally {
      postRequest.restore();
    }
  });
});
