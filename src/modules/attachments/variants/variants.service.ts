import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../../prisma/prisma.service";
import { StorageService } from "../storage/storage.service";
import {
  VariantTransformation,
  VariantDefinition,
  DEFAULT_VARIANTS,
} from "./variant.interface";
import * as crypto from "crypto";

/**
 * VariantsService handles image variant generation.
 *
 * To use this service, install sharp:
 *   npm install sharp
 *   npm install -D @types/sharp
 */
@Injectable()
export class VariantsService {
  private readonly logger = new Logger(VariantsService.name);
  private sharp: typeof import("sharp") | null = null;

  constructor(
    private prisma: PrismaService,
    private storageService: StorageService,
  ) {
    this.initSharp();
  }

  private async initSharp() {
    try {
      this.sharp = (await import("sharp")).default;
    } catch {
      this.logger.warn(
        "Sharp not installed. Image variants will not be available. " +
          "Install with: npm install sharp",
      );
    }
  }

  /**
   * Get or create a variant for a blob.
   * Returns the variant URL if it exists, or generates it if not.
   */
  async getOrCreateVariant(
    blobId: bigint,
    variantName: string,
  ): Promise<string> {
    const variant = DEFAULT_VARIANTS[variantName];
    if (!variant) {
      throw new NotFoundException(`Variant "${variantName}" not defined`);
    }

    const blob = await this.prisma.blob.findUnique({
      where: { id: blobId },
    });

    if (!blob) {
      throw new NotFoundException("Blob not found");
    }

    // Check if this is an image
    if (!blob.contentType?.startsWith("image/")) {
      throw new NotFoundException("Blob is not an image");
    }

    const variationDigest = this.generateDigest(variant.transformations);

    // Check if variant already exists
    const existingVariant = await this.prisma.variantRecord.findUnique({
      where: {
        blobId_variationDigest: {
          blobId,
          variationDigest,
        },
      },
    });

    if (existingVariant) {
      const variantKey = this.getVariantKey(blob.key, variationDigest);
      return this.storageService.getUrl(variantKey);
    }

    // Generate the variant
    return this.generateVariant(blob, variant);
  }

  /**
   * Generate a new variant for a blob.
   */
  async generateVariant(
    blob: { id: bigint; key: string; contentType: string | null },
    variant: VariantDefinition,
  ): Promise<string> {
    if (!this.sharp) {
      throw new Error(
        "Sharp not installed. Install with: npm install sharp",
      );
    }

    const variationDigest = this.generateDigest(variant.transformations);
    const variantKey = this.getVariantKey(blob.key, variationDigest);

    // For local storage, we need to read the file from disk
    // For S3, we'd download from S3
    // This is a simplified implementation - in production you'd handle this differently
    const originalPath = `./uploads/${blob.key}`;

    try {
      let sharpInstance = this.sharp(originalPath);

      // Apply transformations
      if (variant.transformations.width || variant.transformations.height) {
        sharpInstance = sharpInstance.resize({
          width: variant.transformations.width,
          height: variant.transformations.height,
          fit: variant.transformations.fit || "inside",
          withoutEnlargement: true,
        });
      }

      // Convert format
      const format = variant.transformations.format || "webp";
      const quality = variant.transformations.quality || 80;

      switch (format) {
        case "jpeg":
          sharpInstance = sharpInstance.jpeg({ quality });
          break;
        case "png":
          sharpInstance = sharpInstance.png({ quality });
          break;
        case "webp":
          sharpInstance = sharpInstance.webp({ quality });
          break;
        case "avif":
          sharpInstance = sharpInstance.avif({ quality });
          break;
      }

      const buffer = await sharpInstance.toBuffer();

      // Upload variant to storage
      const contentType = `image/${format}`;
      await this.storageService.upload(variantKey, buffer, contentType);

      // Create variant record
      await this.prisma.variantRecord.create({
        data: {
          blobId: blob.id,
          variationDigest,
        },
      });

      this.logger.log(
        `Generated variant "${variant.name}" for blob ${blob.id}`,
      );

      return this.storageService.getUrl(variantKey);
    } catch (error) {
      this.logger.error(
        `Failed to generate variant: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
      throw error;
    }
  }

  /**
   * Pre-generate all default variants for a blob.
   */
  async generateAllVariants(blobId: bigint): Promise<Record<string, string>> {
    const blob = await this.prisma.blob.findUnique({
      where: { id: blobId },
    });

    if (!blob) {
      throw new NotFoundException("Blob not found");
    }

    if (!blob.contentType?.startsWith("image/")) {
      throw new NotFoundException("Blob is not an image");
    }

    const results: Record<string, string> = {};

    for (const [name, variant] of Object.entries(DEFAULT_VARIANTS)) {
      try {
        results[name] = await this.getOrCreateVariant(blobId, name);
      } catch (error) {
        this.logger.error(
          `Failed to generate variant "${name}": ${error instanceof Error ? error.message : "Unknown error"}`,
        );
      }
    }

    return results;
  }

  /**
   * Delete all variants for a blob.
   */
  async deleteVariants(blobId: bigint): Promise<void> {
    const blob = await this.prisma.blob.findUnique({
      where: { id: blobId },
      include: { variantRecords: true },
    });

    if (!blob) {
      return;
    }

    for (const variant of blob.variantRecords) {
      const variantKey = this.getVariantKey(blob.key, variant.variationDigest);
      try {
        await this.storageService.delete(variantKey);
      } catch (error) {
        this.logger.error(
          `Failed to delete variant file: ${error instanceof Error ? error.message : "Unknown error"}`,
        );
      }
    }

    await this.prisma.variantRecord.deleteMany({
      where: { blobId },
    });
  }

  /**
   * Get all variant URLs for a blob.
   */
  async getVariantUrls(blobId: bigint): Promise<Record<string, string>> {
    const blob = await this.prisma.blob.findUnique({
      where: { id: blobId },
      include: { variantRecords: true },
    });

    if (!blob) {
      throw new NotFoundException("Blob not found");
    }

    const urls: Record<string, string> = {
      original: this.storageService.getUrl(blob.key),
    };

    // Map variation digests back to variant names
    for (const [name, variant] of Object.entries(DEFAULT_VARIANTS)) {
      const digest = this.generateDigest(variant.transformations);
      const existingVariant = blob.variantRecords.find(
        (v) => v.variationDigest === digest,
      );
      if (existingVariant) {
        urls[name] = this.storageService.getUrl(
          this.getVariantKey(blob.key, digest),
        );
      }
    }

    return urls;
  }

  private generateDigest(transformations: VariantTransformation): string {
    const str = JSON.stringify(transformations);
    return crypto.createHash("sha256").update(str).digest("hex").slice(0, 16);
  }

  private getVariantKey(originalKey: string, digest: string): string {
    const parts = originalKey.split(".");
    const ext = parts.length > 1 ? parts.pop() : "";
    const base = parts.join(".");
    return ext ? `variants/${base}_${digest}.${ext}` : `variants/${base}_${digest}`;
  }
}
