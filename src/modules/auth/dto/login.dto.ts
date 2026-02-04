import { z } from "zod";
import { createZodDto } from "nestjs-zod";

export const loginSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(1),
  })
  .strip();

export class LoginDto extends createZodDto(loginSchema) {}

export type Login = z.infer<typeof loginSchema>;
