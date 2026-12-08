type DocumentKind = "ENROLLMENT_CERTIFICATE" | "CNH";
type DocumentValidationStatus = "APPROVED" | "ANALYSIS" | "REJECTED";

interface UserDocumentEntity {
  readonly id: string;
  readonly kind: DocumentKind;
  readonly originalFilename: string;
  readonly url: string;
  readonly validationStatus: DocumentValidationStatus;
  readonly createdAt: string;
}

export type { DocumentKind, DocumentValidationStatus, UserDocumentEntity };
