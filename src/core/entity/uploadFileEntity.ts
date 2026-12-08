interface UploadFileEntity {
  readonly uri: string;
  readonly name: string;
  readonly type: string;
  readonly size?: number;
}

export type { UploadFileEntity };
