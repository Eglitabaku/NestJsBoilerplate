import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../prisma/prisma.service";
import { RecordType } from "./enums/record-type.enum";
import { StorageService } from "./storage/storage.service";
import * as crypto from "crypto";

@Injectable()
export class AttachmentsService {
  constructor(
    private prisma: PrismaService,
    private storageService: StorageService,
    private configService: ConfigService,
  ) {}

  private readonly recordTypeOwnershipChecks: Record<
    RecordType,
    (recordId: bigint, userId: bigint) => Promise<boolean>
  > = {
    [RecordType.User]: async (recordId, userId) => recordId === userId,
    [RecordType.Post]: async (recordId, userId) => {
      const post = await this.prisma.post.findUnique({
        where: { id: recordId },
      });
      return post?.authorId === userId;
    },
  };

  async generatePresignedUrl(filename: string, contentType: string) {
    const key = this.generateKey(filename);
    const serviceName =
      this.configService.get<string>("STORAGE_PROVIDER") || "local";

    const blob = await this.prisma.blob.create({
      data: {
        key,
        filename,
        contentType,
        byteSize: BigInt(0),
        serviceName,
      },
    });

    const { url, headers } = await this.storageService.getSignedUploadUrl(
      key,
      contentType,
    );

    return {
      url,
      headers,
      blob_id: blob.id.toString(),
      key,
    };
  }

  async attach(
    recordType: RecordType,
    recordId: bigint,
    name: string,
    blobId: bigint,
  ) {
    const blob = await this.prisma.blob.findUnique({
      where: { id: blobId },
    });

    if (!blob) {
      throw new NotFoundException("Blob not found");
    }

    return this.prisma.attachment.create({
      data: {
        name,
        recordType,
        recordId,
        blobId,
      },
    });
  }

  async remove(id: bigint, userId: bigint) {
    const attachment = await this.prisma.attachment.findUnique({
      where: { id },
      include: { blob: true },
    });

    if (!attachment) {
      throw new NotFoundException("Attachment not found");
    }

    const recordType = attachment.recordType as RecordType;
    const ownershipCheck = this.recordTypeOwnershipChecks[recordType];

    if (!ownershipCheck) {
      throw new UnauthorizedException("Unknown record type");
    }

    const isOwner = await ownershipCheck(attachment.recordId, userId);
    if (!isOwner) {
      throw new UnauthorizedException();
    }

    await this.prisma.attachment.delete({
      where: { id },
    });

    const otherAttachments = await this.prisma.attachment.count({
      where: { blobId: attachment.blobId },
    });

    if (otherAttachments === 0 && attachment.blob) {
      await this.deleteBlob(attachment.blob.id);
    }

    return attachment;
  }

  async deleteBlob(blobId: bigint) {
    const blob = await this.prisma.blob.findUnique({
      where: { id: blobId },
    });

    if (!blob) {
      return;
    }

    await this.storageService.delete(blob.key);

    await this.prisma.variantRecord.deleteMany({
      where: { blobId },
    });

    await this.prisma.blob.delete({
      where: { id: blobId },
    });
  }

  async findBlobById(id: bigint) {
    return this.prisma.blob.findUnique({
      where: { id },
    });
  }

  getBlobUrl(key: string): string {
    return this.storageService.getUrl(key);
  }

  private generateKey(filename: string): string {
    const uuid = crypto.randomUUID();
    const ext = filename.split(".").pop() || "";
    return ext ? `${uuid}.${ext}` : uuid;
  }
}
