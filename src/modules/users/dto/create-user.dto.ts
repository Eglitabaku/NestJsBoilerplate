import { z } from "zod";
import { createZodDto } from "nestjs-zod";

export const createUserSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(8),
    firstName: z.string().min(1).max(20),
    lastName: z.string().min(1).max(50),
    address: z.string().optional(),
    phone: z.string().optional(),
    avatar: z.string().optional(),
  })
  .strip();

export class CreateUserDto extends createZodDto(createUserSchema) {}

export type CreateUser = z.infer<typeof createUserSchema>;
