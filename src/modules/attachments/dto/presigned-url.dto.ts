import { z } from "zod";
import { createZodDto } from "nestjs-zod";

export const presignedUrlSchema = z
  .object({
    filename: z.string().min(1),
    content_type: z.string().min(1),
  })
  .strip();

export class PresignedUrlDto extends createZodDto(presignedUrlSchema) {}

export type PresignedUrl = z.infer<typeof presignedUrlSchema>;
