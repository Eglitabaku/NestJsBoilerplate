import { z } from "zod";
import { createZodDto } from "nestjs-zod";
import { createUserSchema } from "./create-user.dto";

export const updateUserSchema = createUserSchema.partial().strip();

export class UpdateUserDto extends createZodDto(updateUserSchema) {}

export type UpdateUser = z.infer<typeof updateUserSchema>;
