import { Injectable, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { StorageProvider } from "./storage.interface";
import { LocalStorageProvider } from "./local-storage.provider";
import { S3StorageProvider } from "./s3-storage.provider";

@Injectable()
export class StorageService implements OnModuleInit {
  private provider: StorageProvider;

  constructor(
    private configService: ConfigService,
    private localStorageProvider: LocalStorageProvider,
    private s3StorageProvider: S3StorageProvider,
  ) {}

  onModuleInit() {
    const providerType =
      this.configService.get<string>("STORAGE_PROVIDER") || "local";

    if (providerType === "s3") {
      this.provider = this.s3StorageProvider;
    } else {
      this.provider = this.localStorageProvider;
    }
  }

  async upload(key: string, data: Buffer, contentType: string): Promise<void> {
    return this.provider.upload(key, data, contentType);
  }

  async delete(key: string): Promise<void> {
    return this.provider.delete(key);
  }

  getUrl(key: string): string {
    return this.provider.getUrl(key);
  }

  async getSignedUploadUrl(
    key: string,
    contentType: string,
    expiresIn?: number,
  ): Promise<{ url: string; headers: Record<string, string> }> {
    return this.provider.getSignedUploadUrl(key, contentType, expiresIn);
  }

  async exists(key: string): Promise<boolean> {
    return this.provider.exists(key);
  }
}
