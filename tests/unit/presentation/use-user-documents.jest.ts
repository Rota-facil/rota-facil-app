import { describe, expect, it, jest } from "@jest/globals";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { UploadFileEntity } from "@/core/entity/uploadFileEntity";
import type { UserDocumentEntity } from "@/core/entity/userDocumentEntity";
import { DocumentService } from "@/core/service/documentService";
import { HttpServerError } from "@/errors/errors";
import { handleError } from "@/errors/handleError";
import { useUserDocuments } from "@/hooks/useUserDocuments";

jest.mock("@/core/service/documentService", () => ({
  DocumentService: {
    getRequiredDocumentsForCurrentUser: jest.fn(),
    uploadCnh: jest.fn(),
    uploadEnrollmentCertificate: jest.fn(),
  },
}));

jest.mock("@/errors/handleError", () => ({
  handleError: jest.fn(),
}));

const getRequiredDocumentsForCurrentUser = jest.mocked(
  DocumentService.getRequiredDocumentsForCurrentUser,
);
const uploadCnh = jest.mocked(DocumentService.uploadCnh);
const uploadEnrollmentCertificate = jest.mocked(DocumentService.uploadEnrollmentCertificate);
const mockedHandleError = jest.mocked(handleError);

const document: UserDocumentEntity = {
  createdAt: "2026-12-08T10:00:00Z",
  id: "document-1",
  kind: "ENROLLMENT_CERTIFICATE",
  originalFilename: "certificado.pdf",
  url: "https://files.example.com/certificado.pdf",
  validationStatus: "ANALYSIS",
};

const file: UploadFileEntity = {
  name: "certificado.pdf",
  type: "application/pdf",
  uri: "file:///certificado.pdf",
};

describe("useUserDocuments", () => {
  it("carrega o documento do papel e usa o upload de certificado para estudante", async () => {
    getRequiredDocumentsForCurrentUser.mockResolvedValue([document]);
    uploadEnrollmentCertificate.mockResolvedValue({ ...document, validationStatus: "ANALYSIS" });

    const { result } = await renderHook(() => useUserDocuments("STUDENT"));

    await waitFor(() => expect(result.current.document).toEqual(document));
    expect(getRequiredDocumentsForCurrentUser).toHaveBeenCalledWith("STUDENT");

    await act(async () => {
      await result.current.uploadDocument(file);
    });

    expect(uploadEnrollmentCertificate).toHaveBeenCalledWith(file);
    expect(result.current.uploadError).toBeNull();
    expect(result.current.isUploading).toBe(false);
  });

  it("usa o upload de CNH para motorista", async () => {
    const driverDocument: UserDocumentEntity = { ...document, kind: "CNH" };
    getRequiredDocumentsForCurrentUser.mockResolvedValue([driverDocument]);
    uploadCnh.mockResolvedValue(driverDocument);

    const { result } = await renderHook(() => useUserDocuments("DRIVER"));

    await waitFor(() => expect(result.current.document).toEqual(driverDocument));

    await act(async () => {
      await result.current.uploadDocument(file);
    });

    expect(uploadCnh).toHaveBeenCalledWith(file);
    expect(uploadEnrollmentCertificate).not.toHaveBeenCalled();
  });

  it("expõe erro de carregamento e chama o tratamento global", async () => {
    const error = new HttpServerError("Falha ao carregar documentos", 503);
    getRequiredDocumentsForCurrentUser.mockRejectedValue(error);

    const { result } = await renderHook(() => useUserDocuments("STUDENT"));

    await waitFor(() => expect(result.current.error).toBe("Falha ao carregar documentos"));
    expect(result.current.document).toBeNull();
    expect(result.current.isLoading).toBe(false);
    expect(mockedHandleError).toHaveBeenCalledWith(error);
  });

  it("expõe erro de upload e encerra o estado de envio", async () => {
    getRequiredDocumentsForCurrentUser.mockResolvedValue([]);
    const error = new Error("Falha ao enviar documento");
    uploadEnrollmentCertificate.mockRejectedValue(error);

    const { result } = await renderHook(() => useUserDocuments("STUDENT"));

    await act(async () => {
      await result.current.uploadDocument(file);
    });

    expect(result.current.uploadError).toBe("Falha ao enviar documento");
    expect(result.current.isUploading).toBe(false);
    expect(mockedHandleError).toHaveBeenCalledWith(error);
  });

  it("não chama o serviço quando não há papel autenticado", async () => {
    const { result } = await renderHook(() => useUserDocuments(null));

    await act(async () => {
      await result.current.loadDocuments();
      await result.current.uploadDocument(file);
    });

    expect(getRequiredDocumentsForCurrentUser).not.toHaveBeenCalled();
    expect(uploadEnrollmentCertificate).not.toHaveBeenCalled();
    expect(uploadCnh).not.toHaveBeenCalled();
  });
});
