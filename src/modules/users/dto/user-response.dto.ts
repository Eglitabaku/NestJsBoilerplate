import { z } from "zod";
import { createZodDto } from "nestjs-zod";

export const userResponseSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  address: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  confirmedAt: z.date().nullable().optional(),
  createdAt: z.date(),
  avatarUrl: z.string().nullable().optional(),
});

export class UserResponseDto extends createZodDto(userResponseSchema) {}

export type UserResponse = z.infer<typeof userResponseSchema>;
