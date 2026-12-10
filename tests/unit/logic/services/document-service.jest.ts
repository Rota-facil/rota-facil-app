import { describe, expect, it, jest } from "@jest/globals";
import type { UploadFileEntity } from "@/core/entity/uploadFileEntity";
import type { UserDocumentEntity } from "@/core/entity/userDocumentEntity";
import { DocumentService } from "@/core/service/documentService";
import { StorageService } from "@/core/service/storageService";
import { HttpServerError } from "@/errors/errors";
import type { FileWithValidationResponseDTO } from "@/http/dto/documentDTO";
import { DocumentRequest } from "@/http/request/documentRequest";

jest.mock("@/core/service/storageService", () => ({
  STORAGE_KEYS: { AUTH_TOKEN: "auth_token" },
  StorageService: { get: jest.fn() },
}));

jest.mock("@/http/request/documentRequest", () => ({
  DocumentRequest: {
    fetchMyCnh: jest.fn(),
    fetchMyEnrollmentCertificate: jest.fn(),
    uploadCnh: jest.fn(),
    uploadEnrollmentCertificate: jest.fn(),
  },
}));

const getStorage = jest.mocked(StorageService.get);
const fetchMyCnh = jest.mocked(DocumentRequest.fetchMyCnh);
const fetchMyEnrollmentCertificate = jest.mocked(DocumentRequest.fetchMyEnrollmentCertificate);
const uploadCnh = jest.mocked(DocumentRequest.uploadCnh);
const uploadEnrollmentCertificate = jest.mocked(DocumentRequest.uploadEnrollmentCertificate);

const certificateDTO: FileWithValidationResponseDTO = {
  createdAt: "2026-12-08T10:00:00Z",
  fileCategory: "ENROLLMENT_CERTIFICATE",
  id: "document-1",
  originalFilename: "certificado.pdf",
  url: "https://files.example.com/certificado.pdf",
  validationStatus: "APPROVED",
};

const cnhDTO: FileWithValidationResponseDTO = {
  ...certificateDTO,
  fileCategory: "CNH",
  id: "document-2",
  originalFilename: "cnh.pdf",
};

const certificateEntity: UserDocumentEntity = {
  createdAt: certificateDTO.createdAt,
  kind: certificateDTO.fileCategory,
  id: certificateDTO.id,
  originalFilename: certificateDTO.originalFilename,
  url: certificateDTO.url,
  validationStatus: certificateDTO.validationStatus,
};

const cnhEntity: UserDocumentEntity = {
  createdAt: cnhDTO.createdAt,
  kind: cnhDTO.fileCategory,
  id: cnhDTO.id,
  originalFilename: cnhDTO.originalFilename,
  url: cnhDTO.url,
  validationStatus: cnhDTO.validationStatus,
};

const file: UploadFileEntity = {
  name: "documento.pdf",
  type: "application/pdf",
  uri: "file:///documento.pdf",
};

beforeEach(() => {
  getStorage.mockResolvedValue("access-token");
});

describe("DocumentService", () => {
  it("busca o certificado para estudante e mapeia a entidade", async () => {
    fetchMyEnrollmentCertificate.mockResolvedValue(certificateDTO);

    await expect(DocumentService.getRequiredDocumentsForCurrentUser("STUDENT")).resolves.toEqual([
      certificateEntity,
    ]);

    expect(fetchMyEnrollmentCertificate).toHaveBeenCalledWith("access-token");
    expect(fetchMyCnh).not.toHaveBeenCalled();
  });

  it("busca a CNH para motorista", async () => {
    fetchMyCnh.mockResolvedValue(cnhDTO);

    await expect(DocumentService.getRequiredDocumentsForCurrentUser("DRIVER")).resolves.toEqual([
      cnhEntity,
    ]);

    expect(fetchMyCnh).toHaveBeenCalledWith("access-token");
    expect(fetchMyEnrollmentCertificate).not.toHaveBeenCalled();
  });

  it("converte 404 em lista vazia", async () => {
    fetchMyEnrollmentCertificate.mockRejectedValue(new HttpServerError("Não encontrado", 404));

    await expect(DocumentService.getRequiredDocumentsForCurrentUser("STUDENT")).resolves.toEqual(
      [],
    );
  });

  it("propaga erros diferentes de 404", async () => {
    const error = new HttpServerError("Falha no servidor", 503);
    fetchMyEnrollmentCertificate.mockRejectedValue(error);

    await expect(DocumentService.getRequiredDocumentsForCurrentUser("STUDENT")).rejects.toBe(error);
  });

  it("rejeita resposta de documento incompatível com o papel", async () => {
    fetchMyEnrollmentCertificate.mockResolvedValue(cnhDTO);

    await expect(
      DocumentService.getRequiredDocumentsForCurrentUser("STUDENT"),
    ).rejects.toMatchObject({ message: "Resposta de documento incompatível com o perfil." });
  });

  it("usa o request de upload correspondente ao papel", async () => {
    uploadEnrollmentCertificate.mockResolvedValue(certificateDTO);
    uploadCnh.mockResolvedValue(cnhDTO);

    await expect(DocumentService.uploadEnrollmentCertificate(file)).resolves.toEqual(
      certificateEntity,
    );
    await expect(DocumentService.uploadCnh(file)).resolves.toEqual(cnhEntity);

    expect(uploadEnrollmentCertificate).toHaveBeenCalledWith("access-token", file);
    expect(uploadCnh).toHaveBeenCalledWith("access-token", file);
  });
});
