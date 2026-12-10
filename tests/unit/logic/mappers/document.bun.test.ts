import { describe, expect, it } from "bun:test";
import { documentMapper } from "@/core/mappers/documentMapper";
import { HttpClientError } from "@/errors/errors";

const baseDocument = {
  id: "file-1",
  originalFilename: "documento.pdf",
  url: "https://files.example.com/documento.pdf",
  fileCategory: "ENROLLMENT_CERTIFICATE",
  validationStatus: "APPROVED",
  createdAt: "2026-12-08T10:00:00Z",
};

describe("Conversão de documentos da API para o domínio", () => {
  it("converte um certificado aprovado", () => {
    expect(documentMapper.toEntity(baseDocument)).toEqual({
      id: "file-1",
      kind: "ENROLLMENT_CERTIFICATE",
      originalFilename: "documento.pdf",
      url: "https://files.example.com/documento.pdf",
      validationStatus: "APPROVED",
      createdAt: "2026-12-08T10:00:00Z",
    });
  });

  it("converte uma CNH em análise", () => {
    expect(
      documentMapper.toEntity({
        ...baseDocument,
        fileCategory: "CNH",
        validationStatus: "ANALYSIS",
      }).validationStatus,
    ).toBe("ANALYSIS");
  });

  it("preserva o estado rejeitado", () => {
    expect(
      documentMapper.toEntity({ ...baseDocument, validationStatus: "REJECTED" }).validationStatus,
    ).toBe("REJECTED");
  });

  it("rejeita campos obrigatórios ausentes", () => {
    const response = { ...baseDocument, url: undefined };

    expect(() => documentMapper.toEntity(response)).toThrow(HttpClientError);
  });

  it("rejeita categoria desconhecida", () => {
    const response = { ...baseDocument, fileCategory: "PROFILE_PIC" };

    expect(() => documentMapper.toEntity(response)).toThrow(HttpClientError);
  });

  it("rejeita status desconhecido", () => {
    const response = { ...baseDocument, validationStatus: "PENDING" };

    expect(() => documentMapper.toEntity(response)).toThrow(HttpClientError);
  });
});
