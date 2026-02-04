import { Injectable, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { StorageProvider } from "./storage.interface";

/**
 * S3 Storage Provider
 *
 * To use this provider, install the AWS SDK:
 *   npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
 *
 * Required environment variables:
 *   - STORAGE_S3_BUCKET
 *   - STORAGE_S3_REGION
 *   - AWS_ACCESS_KEY_ID
 *   - AWS_SECRET_ACCESS_KEY
 */
@Injectable()
export class S3StorageProvider implements StorageProvider, OnModuleInit {
  private s3Client: unknown;
  private readonly bucket: string;
  private readonly region: string;

  constructor(private configService: ConfigService) {
    this.bucket = this.configService.get<string>("STORAGE_S3_BUCKET") || "";
    this.region = this.configService.get<string>("STORAGE_S3_REGION") || "";
  }

  async onModuleInit() {
    try {
      // Dynamically import AWS SDK to make it optional
      const { S3Client } = await import("@aws-sdk/client-s3");
      this.s3Client = new S3Client({
        region: this.region,
        credentials: {
          accessKeyId:
            this.configService.get<string>("AWS_ACCESS_KEY_ID") || "",
          secretAccessKey:
            this.configService.get<string>("AWS_SECRET_ACCESS_KEY") || "",
        },
      });
    } catch {
      console.warn(
        "AWS SDK not installed. S3 storage will not be available. " +
          "Install with: npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner",
      );
    }
  }

  async upload(key: string, data: Buffer, contentType: string): Promise<void> {
    this.ensureS3Client();
    const { PutObjectCommand } = await import("@aws-sdk/client-s3");
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: data,
      ContentType: contentType,
    });
    await (this.s3Client as { send: (cmd: unknown) => Promise<unknown> }).send(
      command,
    );
  }

  async delete(key: string): Promise<void> {
    this.ensureS3Client();
    const { DeleteObjectCommand } = await import("@aws-sdk/client-s3");
    const command = new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });
    await (this.s3Client as { send: (cmd: unknown) => Promise<unknown> }).send(
      command,
    );
  }

  getUrl(key: string): string {
    return `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`;
  }

  async getSignedUploadUrl(
    key: string,
    contentType: string,
    expiresIn = 3600,
  ): Promise<{ url: string; headers: Record<string, string> }> {
    this.ensureS3Client();
    const { PutObjectCommand } = await import("@aws-sdk/client-s3");
    const { getSignedUrl } = await import("@aws-sdk/s3-request-presigner");

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType,
    });

    const url = await getSignedUrl(
      this.s3Client as Parameters<typeof getSignedUrl>[0],
      command,
      { expiresIn },
    );

    return {
      url,
      headers: {
        "Content-Type": contentType,
      },
    };
  }

  async exists(key: string): Promise<boolean> {
    this.ensureS3Client();
    const { HeadObjectCommand } = await import("@aws-sdk/client-s3");
    try {
      const command = new HeadObjectCommand({
        Bucket: this.bucket,
        Key: key,
      });
      await (
        this.s3Client as { send: (cmd: unknown) => Promise<unknown> }
      ).send(command);
      return true;
    } catch {
      return false;
    }
  }

  private ensureS3Client() {
    if (!this.s3Client) {
      throw new Error(
        "S3 client not initialized. Make sure AWS SDK is installed and credentials are configured.",
      );
    }
  }
}
