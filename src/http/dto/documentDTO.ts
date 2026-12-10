type DocumentFileCategoryDTO = "ENROLLMENT_CERTIFICATE" | "CNH";
type DocumentValidationStatusDTO = "APPROVED" | "ANALYSIS" | "REJECTED";

interface FileWithValidationResponseDTO {
  id: string;
  originalFilename: string;
  url: string;
  fileCategory: DocumentFileCategoryDTO;
  validationStatus: DocumentValidationStatusDTO;
  createdAt: string;
}

export type { DocumentFileCategoryDTO, DocumentValidationStatusDTO, FileWithValidationResponseDTO };
