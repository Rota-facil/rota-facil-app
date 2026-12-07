import { describe, expect, it } from "bun:test";
import { evaluationMapper } from "@/core/mappers/evaluationMapper";

describe("Conversão de avaliações da API para o domínio", () => {
  it("preserva os campos da resposta de avaliação na entidade", () => {
    const response = {
      senderEmail: "sender@example.com",
      receiverEmail: "receiver@example.com",
      note: 5,
      feedback: "Avaliação positiva",
      createdAt: "2026-12-07T10:00:00Z",
    };

    expect(evaluationMapper.toEntity(response)).toEqual(response);
  });

  it("preserva texto vazio sem criar valor padrão", () => {
    const response = {
      senderEmail: "sender@example.com",
      receiverEmail: "receiver@example.com",
      note: 1,
      feedback: "",
      createdAt: "2026-12-07T10:00:00Z",
    };

    expect(evaluationMapper.toEntity(response).feedback).toBe("");
  });
});
