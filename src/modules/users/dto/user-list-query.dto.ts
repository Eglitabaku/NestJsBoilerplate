import { z } from "zod";
import { createZodDto } from "nestjs-zod";

export const userListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(100).default(20),
    email: z.string().optional(),
    fullName: z.string().optional(),
  })
  .strip();

export class UserListQueryDto extends createZodDto(userListQuerySchema) {}

export type UserListQuery = z.infer<typeof userListQuerySchema>;
