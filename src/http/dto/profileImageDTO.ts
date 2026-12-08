interface FileResponseDTO {
  readonly id: string;
  readonly originalFilename: string;
  readonly url: string;
  readonly fileCategory: string;
  readonly createdAt: string;
}

export type { FileResponseDTO };
