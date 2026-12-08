import type { UploadFileEntity } from "@/core/entity/uploadFileEntity";
import type { FileWithValidationResponseDTO } from "../dto/documentDTO";
import { httpClient } from "../httpClient/httpClient";

const DocumentRequest = {
  async fetchMyEnrollmentCertificate(accessToken: string): Promise<FileWithValidationResponseDTO> {
    return httpClient.get<FileWithValidationResponseDTO>("/documents/enrollment-certificate", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },

  async uploadEnrollmentCertificate(
    accessToken: string,
    file: UploadFileEntity,
  ): Promise<FileWithValidationResponseDTO> {
    return httpClient.postFormData<FileWithValidationResponseDTO>(
      "/documents/enrollment-certificate",
      createFileFormData(file),
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
  },

  async fetchMyCnh(accessToken: string): Promise<FileWithValidationResponseDTO> {
    return httpClient.get<FileWithValidationResponseDTO>("/documents/cnh", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },

  async uploadCnh(
    accessToken: string,
    file: UploadFileEntity,
  ): Promise<FileWithValidationResponseDTO> {
    return httpClient.postFormData<FileWithValidationResponseDTO>(
      "/documents/cnh",
      createFileFormData(file),
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
  },
};

function createFileFormData(file: UploadFileEntity): FormData {
  const formData = new FormData();

  formData.append("file", {
    uri: file.uri,
    name: file.name,
    type: file.type,
  } as unknown as Blob);

  return formData;
}

export { DocumentRequest };
