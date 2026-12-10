import type {
  DocumentKind,
  DocumentValidationStatus,
  UserDocumentEntity,
} from "@/core/entity/userDocumentEntity";
import { HttpClientError } from "@/errors/errors";
import type { FileWithValidationResponseDTO } from "@/http/dto/documentDTO";

const documentMapper = {
  toEntity(dto: unknown): UserDocumentEntity {
    if (!isFileWithValidationResponseDTO(dto)) {
      throw new HttpClientError("Resposta de documento inválida.");
    }

    return {
      id: dto.id,
      kind: dto.fileCategory,
      originalFilename: dto.originalFilename,
      url: dto.url,
      validationStatus: dto.validationStatus,
      createdAt: dto.createdAt,
    };
  },
};

function isFileWithValidationResponseDTO(
  value: unknown,
): value is FileWithValidationResponseDTO & { fileCategory: DocumentKind } {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.originalFilename) &&
    isNonEmptyString(value.url) &&
    isDocumentKind(value.fileCategory) &&
    isDocumentValidationStatus(value.validationStatus) &&
    isNonEmptyString(value.createdAt)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isDocumentKind(value: unknown): value is DocumentKind {
  return value === "ENROLLMENT_CERTIFICATE" || value === "CNH";
}

function isDocumentValidationStatus(value: unknown): value is DocumentValidationStatus {
  return value === "APPROVED" || value === "ANALYSIS" || value === "REJECTED";
}

export { documentMapper };
