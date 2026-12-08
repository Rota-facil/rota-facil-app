import { useCallback, useState } from "react";
import type { ProfileImageEntity } from "@/core/entity/profileImageEntity";
import type { UploadFileEntity } from "@/core/entity/uploadFileEntity";
import { ProfileImageService } from "@/core/service/profileImageService";
import { getErrorMessage } from "@/errors/getErrorMessage";
import { handleError } from "@/errors/handleError";

function useProfileImage() {
  const [image, setImage] = useState<ProfileImageEntity | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const loadImage = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const loadedImage = await ProfileImageService.getMine();
      setImage(loadedImage);
      return loadedImage;
    } catch (cause: unknown) {
      setImage(null);
      setError(getErrorMessage(cause, "Não foi possível carregar sua foto de perfil."));
      handleError(cause);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const uploadImage = useCallback(async (file: UploadFileEntity) => {
    setIsUploading(true);
    setUploadError(null);

    try {
      const uploadedImage = await ProfileImageService.uploadMine(file);
      setImage(uploadedImage);
      return uploadedImage;
    } catch (cause: unknown) {
      setUploadError(getErrorMessage(cause, "Não foi possível atualizar sua foto de perfil."));
      handleError(cause);
      return null;
    } finally {
      setIsUploading(false);
    }
  }, []);

  return { error, image, isLoading, isUploading, loadImage, uploadError, uploadImage };
}

export { useProfileImage };
