import { z } from "zod";
import { createZodDto } from "nestjs-zod";

export const createPostSchema = z
  .object({
    title: z.string().min(1),
    content: z.string().min(1),
    attachments: z.array(z.string()).optional(),
  })
  .strip();

export class CreatePostDto extends createZodDto(createPostSchema) {}

export type CreatePost = z.infer<typeof createPostSchema>;

export const updatePostSchema = createPostSchema.partial().strip();

export class UpdatePostDto extends createZodDto(updatePostSchema) {}

export type UpdatePost = z.infer<typeof updatePostSchema>;
