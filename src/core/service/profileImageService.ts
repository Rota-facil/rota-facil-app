import type { ProfileImageEntity } from "@/core/entity/profileImageEntity";
import type { UploadFileEntity } from "@/core/entity/uploadFileEntity";
import { profileImageMapper } from "@/core/mappers/profileImageMapper";
import { HttpServerError } from "@/errors/errors";
import { ProfileImageRequest } from "@/http/request/profileImageRequest";
import { getRequiredAccessToken } from "./sessionTokenService";

const ProfileImageService = {
  async getMine(): Promise<ProfileImageEntity | null> {
    const accessToken = await getRequiredAccessToken();

    try {
      const dto = await ProfileImageRequest.getMine(accessToken);
      return profileImageMapper.toEntity(dto);
    } catch (cause: unknown) {
      if (cause instanceof HttpServerError && cause.status === 404) return null;
      throw cause;
    }
  },

  async uploadMine(file: UploadFileEntity): Promise<ProfileImageEntity> {
    const accessToken = await getRequiredAccessToken();
    const dto = await ProfileImageRequest.uploadMine(accessToken, file);

    return profileImageMapper.toEntity(dto);
  },
};

export { ProfileImageService };
