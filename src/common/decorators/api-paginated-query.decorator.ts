import { applyDecorators } from "@nestjs/common";
import { ApiQuery } from "@nestjs/swagger";

export interface ApiFilterOption {
  name: string;
  description: string;
  type?: "string" | "number" | "boolean";
  enum?: string[];
}

export function ApiPaginatedQuery(filters: ApiFilterOption[] = []) {
  const decorators = [
    ApiQuery({
      name: "page",
      required: false,
      type: Number,
      description: "Page number (default: 1)",
    }),
    ApiQuery({
      name: "perPage",
      required: false,
      type: Number,
      description: "Items per page (default: 20, max: 100)",
    }),
    ...filters.map((filter) =>
      ApiQuery({
        name: filter.name,
        required: false,
        type: filter.type === "number" ? Number : String,
        enum: filter.enum,
        description: filter.description,
      }),
    ),
  ];

  return applyDecorators(...decorators);
}
