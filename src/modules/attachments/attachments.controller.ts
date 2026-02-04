import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Body,
  UseGuards,
  Req,
} from "@nestjs/common";
import { AttachmentsService } from "./attachments.service";
import { VariantsService } from "./variants/variants.service";
import { PresignedUrlDto } from "./dto/presigned-url.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiParam,
} from "@nestjs/swagger";
import { User } from "@prisma/client";

@ApiTags("attachments")
@Controller("attachments")
export class AttachmentsController {
  constructor(
    private readonly attachmentsService: AttachmentsService,
    private readonly variantsService: VariantsService,
  ) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post("presigned_url")
  @ApiOperation({ summary: "Generate a presigned URL for file upload" })
  @ApiResponse({
    status: 201,
    description: "Presigned URL generated successfully",
  })
  async presignedUrl(@Body() dto: PresignedUrlDto) {
    return this.attachmentsService.generatePresignedUrl(
      dto.filename,
      dto.content_type,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get("blobs/:blobId/variants")
  @ApiOperation({
    summary: "Get all variant URLs for a blob",
    description: "Returns URLs for all existing variants of an image blob",
  })
  @ApiParam({ name: "blobId", description: "The blob ID" })
  @ApiResponse({
    status: 200,
    description: "Variant URLs retrieved successfully",
  })
  async getVariants(@Param("blobId") blobId: string) {
    return this.variantsService.getVariantUrls(BigInt(blobId));
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post("blobs/:blobId/variants")
  @ApiOperation({
    summary: "Generate all variants for a blob",
    description:
      "Pre-generates thumbnail, small, medium, and large variants for an image blob",
  })
  @ApiParam({ name: "blobId", description: "The blob ID" })
  @ApiResponse({
    status: 201,
    description: "Variants generated successfully",
  })
  async generateVariants(@Param("blobId") blobId: string) {
    return this.variantsService.generateAllVariants(BigInt(blobId));
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get("blobs/:blobId/variants/:variantName")
  @ApiOperation({
    summary: "Get or create a specific variant",
    description:
      "Returns the variant URL, generating it if it doesn't exist. " +
      "Available variants: thumbnail, small, medium, large",
  })
  @ApiParam({ name: "blobId", description: "The blob ID" })
  @ApiParam({
    name: "variantName",
    description: "Variant name (thumbnail, small, medium, large)",
  })
  @ApiResponse({
    status: 200,
    description: "Variant URL retrieved or generated",
  })
  async getOrCreateVariant(
    @Param("blobId") blobId: string,
    @Param("variantName") variantName: string,
  ) {
    const url = await this.variantsService.getOrCreateVariant(
      BigInt(blobId),
      variantName,
    );
    return { url, variant: variantName };
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete(":id")
  @ApiOperation({ summary: "Delete an attachment" })
  @ApiResponse({ status: 200, description: "Attachment deleted successfully" })
  async remove(@Param("id") id: string, @Req() req: { user: User }) {
    return this.attachmentsService.remove(BigInt(id), BigInt(req.user.id));
  }
}
