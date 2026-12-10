import type { ProfileImageEntity } from "@/core/entity/profileImageEntity";
import { HttpClientError } from "@/errors/errors";
import type { FileResponseDTO } from "@/http/dto/profileImageDTO";

const profileImageMapper = {
  toEntity(dto: unknown): ProfileImageEntity {
    if (!isFileResponseDTO(dto)) {
      throw new HttpClientError("Resposta de foto de perfil inválida.");
    }

    return {
      id: dto.id,
      originalFilename: dto.originalFilename,
      url: dto.url,
      createdAt: dto.createdAt,
    };
  },
};

function isFileResponseDTO(value: unknown): value is FileResponseDTO {
  if (!value || typeof value !== "object") return false;

  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.id === "string" &&
    typeof candidate.originalFilename === "string" &&
    typeof candidate.url === "string" &&
    candidate.url.length > 0 &&
    typeof candidate.fileCategory === "string" &&
    typeof candidate.createdAt === "string"
  );
}

export { profileImageMapper };
