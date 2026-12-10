import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useCallback } from "react";
import type { UploadFileEntity } from "@/core/entity/uploadFileEntity";
import { normalizeUploadFile, validateUploadFile } from "@/core/service/uploadFileValidation";
import { SoftError } from "@/errors/errors";

async function pickDocumentFile(): Promise<UploadFileEntity | null> {
  const result = await DocumentPicker.getDocumentAsync({
    copyToCacheDirectory: true,
    multiple: false,
    type: "application/pdf",
  });

  if (result.canceled || result.assets.length === 0) {
    return null;
  }

  const [asset] = result.assets;
  const file = normalizeUploadFile({
    name: asset.name,
    size: asset.size,
    type: asset.mimeType,
    uri: asset.uri,
  });

  return validateUploadFile(file, "DOCUMENT");
}

async function pickProfileImageFile(): Promise<UploadFileEntity | null> {
  const permission = await ImagePicker.getMediaLibraryPermissionsAsync();
  const resolvedPermission =
    permission.status === "granted"
      ? permission
      : await ImagePicker.requestMediaLibraryPermissionsAsync(false);

  if (resolvedPermission.status !== "granted") {
    throw new SoftError(
      resolvedPermission.canAskAgain
        ? "Permita o acesso à galeria para selecionar uma foto."
        : "O acesso à galeria está bloqueado. Habilite a permissão nas configurações do dispositivo.",
    );
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    allowsEditing: false,
    allowsMultipleSelection: false,
    base64: false,
    exif: false,
    mediaTypes: ["images"],
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const [asset] = result.assets;
  const file = normalizeUploadFile({
    name: asset.fileName,
    size: asset.fileSize,
    type: asset.mimeType,
    uri: asset.uri,
  });

  return validateUploadFile(file, "PROFILE_IMAGE");
}

function useUploadFilePicker() {
  const pickDocument = useCallback(() => pickDocumentFile(), []);
  const pickProfileImage = useCallback(() => pickProfileImageFile(), []);

  return { pickDocument, pickProfileImage };
}

export { pickDocumentFile, pickProfileImageFile, useUploadFilePicker };
