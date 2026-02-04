import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as fs from "fs/promises";
import * as path from "path";
import { StorageProvider } from "./storage.interface";

@Injectable()
export class LocalStorageProvider implements StorageProvider {
  private readonly uploadDir: string;
  private readonly baseUrl: string;

  constructor(private configService: ConfigService) {
    this.uploadDir =
      this.configService.get<string>("STORAGE_LOCAL_DIR") || "./uploads";
    this.baseUrl =
      this.configService.get<string>("STORAGE_LOCAL_BASE_URL") || "/uploads";
  }

  async upload(key: string, data: Buffer, contentType: string): Promise<void> {
    const filePath = this.getFilePath(key);
    const dir = path.dirname(filePath);

    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(filePath, data);
  }

  async delete(key: string): Promise<void> {
    const filePath = this.getFilePath(key);
    try {
      await fs.unlink(filePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        throw error;
      }
    }
  }

  getUrl(key: string): string {
    return `${this.baseUrl}/${key}`;
  }

  async getSignedUploadUrl(
    key: string,
    contentType: string,
    expiresIn = 3600,
  ): Promise<{ url: string; headers: Record<string, string> }> {
    // For local storage, we return a direct upload endpoint
    // In production, you'd have an endpoint that handles the actual file upload
    return {
      url: `${this.baseUrl}/direct_upload/${key}`,
      headers: {
        "Content-Type": contentType,
      },
    };
  }

  async exists(key: string): Promise<boolean> {
    const filePath = this.getFilePath(key);
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  private getFilePath(key: string): string {
    return path.join(this.uploadDir, key);
  }
}
