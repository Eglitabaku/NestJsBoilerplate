import { z } from "zod";
import { createZodDto } from "nestjs-zod";

export const postAuthorSchema = z.object({
  id: z.string(),
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
});

export const postAttachmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string().nullable(),
});

export const postResponseSchema = z.object({
  id: z.string(),
  title: z.string().nullable(),
  content: z.string().nullable(),
  createdAt: z.date(),
  author: postAuthorSchema.nullable(),
  attachments: z.array(postAttachmentSchema),
});

export class PostResponseDto extends createZodDto(postResponseSchema) {}

export type PostResponse = z.infer<typeof postResponseSchema>;
export type PostAuthor = z.infer<typeof postAuthorSchema>;
export type PostAttachment = z.infer<typeof postAttachmentSchema>;
