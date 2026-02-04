export interface PaginatedResponse<T> {
  records: T[];
  meta: {
    total_count: number;
    current_page: number;
    per_page: number;
  };
}

export function createPaginatedResponse<T>(
  records: T[],
  total: number,
  page: number,
  perPage: number,
): PaginatedResponse<T> {
  return {
    records,
    meta: {
      total_count: total,
      current_page: page,
      per_page: perPage,
    },
  };
}
