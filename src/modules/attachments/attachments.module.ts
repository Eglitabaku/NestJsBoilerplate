import { Module } from "@nestjs/common";
import { AttachmentsService } from "./attachments.service";
import { AttachmentsController } from "./attachments.controller";
import { StorageService } from "./storage/storage.service";
import { LocalStorageProvider } from "./storage/local-storage.provider";
import { S3StorageProvider } from "./storage/s3-storage.provider";
import { BlobCleanupService } from "./blob-cleanup.service";
import { VariantsService } from "./variants/variants.service";

@Module({
  controllers: [AttachmentsController],
  providers: [
    AttachmentsService,
    StorageService,
    LocalStorageProvider,
    S3StorageProvider,
    BlobCleanupService,
    VariantsService,
  ],
  exports: [
    AttachmentsService,
    StorageService,
    BlobCleanupService,
    VariantsService,
  ],
})
export class AttachmentsModule {}
