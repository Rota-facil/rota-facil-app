import type { UploadFileEntity } from "@/core/entity/uploadFileEntity";
import type { FileResponseDTO } from "../dto/profileImageDTO";
import { httpClient } from "../httpClient/httpClient";

const ProfileImageRequest = {
  async getMine(accessToken: string): Promise<FileResponseDTO> {
    return httpClient.get<FileResponseDTO>("/files/users/profile-pic", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },

  async uploadMine(accessToken: string, file: UploadFileEntity): Promise<FileResponseDTO> {
    const formData = new FormData();
    formData.append("file", {
      uri: file.uri,
      name: file.name,
      type: file.type,
    } as unknown as Blob);

    return httpClient.postFormData<FileResponseDTO>("/files/users/profile-pic", formData, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },
};

export { ProfileImageRequest };
