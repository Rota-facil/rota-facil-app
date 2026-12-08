import type { UploadFileEntity } from "@/core/entity/uploadFileEntity";
import { SoftError } from "@/errors/errors";

type UploadFileKind = "DOCUMENT" | "PROFILE_IMAGE";

interface UploadFileMetadata {
  readonly uri: string;
  readonly name?: string | null;
  readonly type?: string | null;
  readonly size?: number | null;
}

const MAX_UPLOAD_FILE_SIZE = 20 * 1024 * 1024;
const allowedImageExtensions = new Set([".heic", ".heif", ".jpeg", ".jpg", ".png", ".webp"]);

function normalizeUploadFile(metadata: UploadFileMetadata): UploadFileEntity {
  const uri = metadata.uri.trim();

  if (!uri) {
    throw new SoftError("Não foi possível identificar o arquivo selecionado.");
  }

  const name = metadata.name?.trim() || getNameFromUri(uri);
  const type = metadata.type?.trim().toLowerCase() || inferMimeType(name);

  if (!name || !type) {
    throw new SoftError("Não foi possível identificar o tipo do arquivo selecionado.");
  }

  if (metadata.size !== undefined && metadata.size !== null) {
    if (!Number.isFinite(metadata.size) || metadata.size < 0) {
      throw new SoftError("O tamanho do arquivo selecionado é inválido.");
    }
  }

  return {
    uri,
    name,
    type,
    ...(metadata.size === undefined || metadata.size === null ? {} : { size: metadata.size }),
  };
}

function validateUploadFile(
  file: UploadFileEntity,
  kind: UploadFileKind,
  maxSize = MAX_UPLOAD_FILE_SIZE,
): UploadFileEntity {
  const extension = getFileExtension(file.name);

  if (file.size !== undefined && file.size > maxSize) {
    throw new SoftError("O arquivo selecionado excede o limite de 20 MB.");
  }

  if (kind === "DOCUMENT") {
    if (file.type !== "application/pdf" || extension !== ".pdf") {
      throw new SoftError("Selecione um arquivo PDF válido.");
    }

    return file;
  }

  if (!file.type.startsWith("image/") || !allowedImageExtensions.has(extension)) {
    throw new SoftError("Selecione uma imagem válida em JPG, PNG, WEBP ou HEIC.");
  }

  return file;
}

function getNameFromUri(uri: string): string | null {
  const path = uri.split(/[?#]/, 1)[0];
  const name = path.slice(path.lastIndexOf("/") + 1);

  return name || null;
}

function getFileExtension(name: string): string {
  const lastDot = name.lastIndexOf(".");

  return lastDot === -1 ? "" : name.slice(lastDot).toLowerCase();
}

function inferMimeType(name: string | null): string | null {
  if (!name) {
    return null;
  }

  const extension = getFileExtension(name);

  if (extension === ".pdf") {
    return "application/pdf";
  }

  if (extension === ".jpg" || extension === ".jpeg") {
    return "image/jpeg";
  }

  if (extension === ".png") {
    return "image/png";
  }

  if (extension === ".webp") {
    return "image/webp";
  }

  if (extension === ".heic" || extension === ".heif") {
    return "image/heic";
  }

  return null;
}

export type { UploadFileKind, UploadFileMetadata };
export { MAX_UPLOAD_FILE_SIZE, normalizeUploadFile, validateUploadFile };
