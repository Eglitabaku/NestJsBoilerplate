import { z, ZodType } from "zod";

export const paginationMetaSchema = z.object({
  currentPage: z.number().int(),
  perPage: z.number().int(),
  totalPages: z.number().int(),
  totalCount: z.number().int(),
});

export type PaginationMeta = z.infer<typeof paginationMetaSchema>;

export function createDataResponseSchema<T extends ZodType>(dataSchema: T) {
  return z.object({
    data: dataSchema,
  });
}

export function createPaginatedResponseSchema<T extends ZodType>(
  recordSchema: T,
) {
  return z.object({
    records: z.array(recordSchema),
    meta: paginationMetaSchema,
  });
}

export const errorSchema = z.object({
  code: z.string(),
  title: z.string(),
  detail: z.string(),
  specific_details: z.record(z.string(), z.unknown()).optional(),
  source: z.object({
    pointer: z.string(),
  }),
});

export const errorResponseSchema = z.object({
  errors: z.array(errorSchema),
});

export type ErrorResponse = z.infer<typeof errorResponseSchema>;
