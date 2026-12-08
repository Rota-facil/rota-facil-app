import { useCallback, useEffect, useState } from "react";
import type { UploadFileEntity } from "@/core/entity/uploadFileEntity";
import type { UserDocumentEntity } from "@/core/entity/userDocumentEntity";
import type { UserRole } from "@/core/entity/userEntity";
import { DocumentService } from "@/core/service/documentService";
import { getErrorMessage } from "@/errors/getErrorMessage";
import { handleError } from "@/errors/handleError";

function useUserDocuments(role: UserRole | null) {
  const [document, setDocument] = useState<UserDocumentEntity | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const loadDocuments = useCallback(async () => {
    if (!role) {
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      const [loadedDocument] = await DocumentService.getRequiredDocumentsForCurrentUser(role);
      setDocument(loadedDocument ?? null);
      return loadedDocument ?? null;
    } catch (cause: unknown) {
      setError(getErrorMessage(cause, "Não foi possível carregar seus documentos."));
      handleError(cause);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [role]);

  const uploadDocument = useCallback(
    async (file: UploadFileEntity) => {
      if (!role) {
        return null;
      }

      setIsUploading(true);
      setUploadError(null);

      try {
        const uploadedDocument =
          role === "STUDENT"
            ? await DocumentService.uploadEnrollmentCertificate(file)
            : await DocumentService.uploadCnh(file);

        setDocument(uploadedDocument);
        return uploadedDocument;
      } catch (cause: unknown) {
        setUploadError(getErrorMessage(cause, "Não foi possível enviar o documento."));
        handleError(cause);
        return null;
      } finally {
        setIsUploading(false);
      }
    },
    [role],
  );

  useEffect(() => {
    setDocument(null);
    setUploadError(null);
    void loadDocuments();
  }, [loadDocuments]);

  return {
    document,
    error,
    isLoading,
    isUploading,
    loadDocuments,
    uploadDocument,
    uploadError,
  };
}

export { useUserDocuments };
