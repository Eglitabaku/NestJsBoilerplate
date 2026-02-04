export interface StorageProvider {
  upload(key: string, data: Buffer, contentType: string): Promise<void>;
  delete(key: string): Promise<void>;
  getUrl(key: string): string;
  getSignedUploadUrl(
    key: string,
    contentType: string,
    expiresIn?: number,
  ): Promise<{ url: string; headers: Record<string, string> }>;
  exists(key: string): Promise<boolean>;
}

export interface StorageConfig {
  provider: "local" | "s3";
  local?: {
    uploadDir: string;
    baseUrl: string;
  };
  s3?: {
    bucket: string;
    region: string;
    accessKeyId: string;
    secretAccessKey: string;
  };
}
