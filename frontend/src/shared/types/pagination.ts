export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  summary?: {
    total: number;
    active: number;
    inactive: number;
    pending: number;
  };
}

export interface PaginatedResult<T> {
  items?: T[];
  data?: T[];
  meta?: PaginationMeta;
  total?: number;
}
