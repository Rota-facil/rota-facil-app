import type { UploadFileEntity } from "@/core/entity/uploadFileEntity";
import type { UserDocumentEntity } from "@/core/entity/userDocumentEntity";
import type { UserRole } from "@/core/entity/userEntity";
import { Mapper } from "@/core/mappers/mappers";
import { HttpClientError, HttpServerError } from "@/errors/errors";
import { DocumentRequest } from "@/http/request/documentRequest";
import { getRequiredDocumentKind } from "./documentEligibility";
import { getRequiredAccessToken } from "./sessionTokenService";

const DocumentService = {
  async getRequiredDocumentsForCurrentUser(role: UserRole): Promise<UserDocumentEntity[]> {
    const accessToken = await getRequiredAccessToken();

    try {
      const document = await fetchDocument(accessToken, role);
      return [mapDocumentForRole(document, role)];
    } catch (error: unknown) {
      if (error instanceof HttpServerError && error.status === 404) {
        return [];
      }

      throw error;
    }
  },

  async uploadEnrollmentCertificate(file: UploadFileEntity): Promise<UserDocumentEntity> {
    const accessToken = await getRequiredAccessToken();
    const document = await DocumentRequest.uploadEnrollmentCertificate(accessToken, file);

    return mapDocumentForRole(document, "STUDENT");
  },

  async uploadCnh(file: UploadFileEntity): Promise<UserDocumentEntity> {
    const accessToken = await getRequiredAccessToken();
    const document = await DocumentRequest.uploadCnh(accessToken, file);

    return mapDocumentForRequiredKind(document, "CNH");
  },
};

function fetchDocument(accessToken: string, role: UserRole) {
  if (role === "STUDENT") {
    return DocumentRequest.fetchMyEnrollmentCertificate(accessToken);
  }

  return DocumentRequest.fetchMyCnh(accessToken);
}

function mapDocumentForRole(
  document: Parameters<typeof Mapper.document.toEntity>[0],
  role: UserRole,
): UserDocumentEntity {
  return mapDocumentForRequiredKind(document, getRequiredDocumentKind(role));
}

function mapDocumentForRequiredKind(
  document: Parameters<typeof Mapper.document.toEntity>[0],
  requiredKind: ReturnType<typeof getRequiredDocumentKind>,
): UserDocumentEntity {
  const entity = Mapper.document.toEntity(document);

  if (entity.kind !== requiredKind) {
    throw new HttpClientError("Resposta de documento incompatível com o perfil.");
  }

  return entity;
}

export { areRequiredDocumentsApproved } from "./documentEligibility";
export { DocumentService };
