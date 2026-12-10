import { describe, expect, it } from "bun:test";
import { normalizeUploadFile, validateUploadFile } from "@/core/service/uploadFileValidation";

describe("Normalização e validação de arquivos de upload", () => {
  it("normaliza um PDF usando o nome da URI e o MIME inferido", () => {
    expect(normalizeUploadFile({ uri: "file:///cache/certificado.pdf", size: 100 })).toEqual({
      uri: "file:///cache/certificado.pdf",
      name: "certificado.pdf",
      type: "application/pdf",
      size: 100,
    });
  });

  it("aceita PDF válido e imagem válida", () => {
    expect(
      validateUploadFile(
        { uri: "file:///documento.pdf", name: "documento.pdf", type: "application/pdf" },
        "DOCUMENT",
      ),
    ).toBeTruthy();
    expect(
      validateUploadFile(
        { uri: "file:///perfil.jpg", name: "perfil.jpg", type: "image/jpeg" },
        "PROFILE_IMAGE",
      ),
    ).toBeTruthy();
  });

  it("rejeita extensão ou MIME incompatível", () => {
    expect(() =>
      validateUploadFile(
        { uri: "file:///documento.png", name: "documento.png", type: "image/png" },
        "DOCUMENT",
      ),
    ).toThrow();
    expect(() =>
      validateUploadFile(
        { uri: "file:///perfil.pdf", name: "perfil.pdf", type: "application/pdf" },
        "PROFILE_IMAGE",
      ),
    ).toThrow();
  });

  it("rejeita arquivo acima do limite técnico", () => {
    expect(() =>
      validateUploadFile(
        {
          uri: "file:///documento.pdf",
          name: "documento.pdf",
          type: "application/pdf",
          size: 20 * 1024 * 1024 + 1,
        },
        "DOCUMENT",
      ),
    ).toThrow();
  });

  it("rejeita metadados sem URI, nome ou tamanho válido", () => {
    expect(() => normalizeUploadFile({ uri: "   " })).toThrow();
    expect(() => normalizeUploadFile({ uri: "file:///cache/sem-extensao" })).toThrow();
    expect(() =>
      normalizeUploadFile({ uri: "file:///cache/documento.pdf", size: Number.NaN }),
    ).toThrow();
  });

  it("infere os formatos de imagem suportados e rejeita formato desconhecido", () => {
    for (const extension of ["jpg", "jpeg", "png", "webp", "heic", "heif"]) {
      expect(normalizeUploadFile({ uri: `file:///cache/foto.${extension}` }).type).toMatch(
        /^image\//,
      );
    }
    expect(() => normalizeUploadFile({ uri: "file:///cache/foto.gif" })).toThrow();
  });
});
