import type { DocumentKind, UserDocumentEntity } from "@/core/entity/userDocumentEntity";
import type { UserRole } from "@/core/entity/userEntity";

const DOCUMENT_ELIGIBILITY_BLOCKED_MESSAGE =
  "Envie e aguarde a aprovação do documento obrigatório antes de continuar.";

function areRequiredDocumentsApproved(
  documents: readonly UserDocumentEntity[],
  role: UserRole,
): boolean {
  const requiredKind = getRequiredDocumentKind(role);

  return documents.some(
    (document) => document.kind === requiredKind && document.validationStatus === "APPROVED",
  );
}

function getRequiredDocumentKind(role: UserRole): DocumentKind {
  return role === "STUDENT" ? "ENROLLMENT_CERTIFICATE" : "CNH";
}

export {
  areRequiredDocumentsApproved,
  DOCUMENT_ELIGIBILITY_BLOCKED_MESSAGE,
  getRequiredDocumentKind,
};
