import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { PrismaService } from "../../prisma/prisma.service";
import { StorageService } from "./storage/storage.service";

@Injectable()
export class BlobCleanupService {
  private readonly logger = new Logger(BlobCleanupService.name);

  // Blobs older than this (in hours) without attachments are considered orphaned
  private readonly ORPHAN_THRESHOLD_HOURS = 24;

  constructor(
    private prisma: PrismaService,
    private storageService: StorageService,
  ) {}

  /**
   * Runs daily at 3 AM to clean up orphaned blobs.
   * Orphaned blobs are those that were created (via presigned URL)
   * but never attached to any record.
   */
  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async cleanupOrphanedBlobs() {
    this.logger.log("Starting orphaned blob cleanup...");

    const thresholdDate = new Date();
    thresholdDate.setHours(
      thresholdDate.getHours() - this.ORPHAN_THRESHOLD_HOURS,
    );

    try {
      // Find blobs that:
      // 1. Have no attachments
      // 2. Were created before the threshold
      const orphanedBlobs = await this.prisma.blob.findMany({
        where: {
          attachments: {
            none: {},
          },
          createdAt: {
            lt: thresholdDate,
          },
        },
        take: 100, // Process in batches to avoid memory issues
      });

      if (orphanedBlobs.length === 0) {
        this.logger.log("No orphaned blobs found.");
        return { deleted: 0 };
      }

      this.logger.log(`Found ${orphanedBlobs.length} orphaned blobs to delete`);

      let deletedCount = 0;
      const errors: Array<{ blobId: bigint; error: string }> = [];

      for (const blob of orphanedBlobs) {
        try {
          // Delete from storage first
          await this.storageService.delete(blob.key);

          // Delete variant records
          await this.prisma.variantRecord.deleteMany({
            where: { blobId: blob.id },
          });

          // Delete blob record
          await this.prisma.blob.delete({
            where: { id: blob.id },
          });

          deletedCount++;
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          this.logger.error(
            `Failed to delete blob ${blob.id}: ${errorMessage}`,
          );
          errors.push({ blobId: blob.id, error: errorMessage });
        }
      }

      this.logger.log(
        `Cleanup completed. Deleted ${deletedCount}/${orphanedBlobs.length} blobs.`,
      );

      if (errors.length > 0) {
        this.logger.warn(`${errors.length} blobs failed to delete`);
      }

      return { deleted: deletedCount, errors };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      this.logger.error(`Cleanup job failed: ${errorMessage}`);
      throw error;
    }
  }

  /**
   * Manual cleanup method that can be called from a controller or CLI
   */
  async runCleanup() {
    return this.cleanupOrphanedBlobs();
  }

  /**
   * Get statistics about orphaned blobs
   */
  async getOrphanedBlobStats() {
    const thresholdDate = new Date();
    thresholdDate.setHours(
      thresholdDate.getHours() - this.ORPHAN_THRESHOLD_HOURS,
    );

    const [orphanedCount, totalOrphanedSize] = await Promise.all([
      this.prisma.blob.count({
        where: {
          attachments: { none: {} },
          createdAt: { lt: thresholdDate },
        },
      }),
      this.prisma.blob.aggregate({
        where: {
          attachments: { none: {} },
          createdAt: { lt: thresholdDate },
        },
        _sum: { byteSize: true },
      }),
    ]);

    return {
      orphanedCount,
      totalOrphanedSize: totalOrphanedSize._sum.byteSize || BigInt(0),
      thresholdHours: this.ORPHAN_THRESHOLD_HOURS,
    };
  }
}
