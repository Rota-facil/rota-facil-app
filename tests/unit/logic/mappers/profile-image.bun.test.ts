import { describe, expect, it } from "bun:test";
import { profileImageMapper } from "@/core/mappers/profileImageMapper";
import { HttpClientError } from "@/errors/errors";

const response = {
  id: "image-1",
  originalFilename: "perfil.jpg",
  url: "https://files.example.com/perfil.jpg",
  fileCategory: "PROFILE_PIC",
  createdAt: "2026-12-08T10:00:00Z",
};

describe("Conversão da foto de perfil da API", () => {
  it("converte uma resposta válida para a entidade interna", () => {
    expect(profileImageMapper.toEntity(response)).toEqual({
      id: response.id,
      originalFilename: response.originalFilename,
      url: response.url,
      createdAt: response.createdAt,
    });
  });

  it("rejeita resposta sem URL utilizável", () => {
    expect(() => profileImageMapper.toEntity({ ...response, url: "" })).toThrow(HttpClientError);
  });
});
