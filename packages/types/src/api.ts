/** Generic paginated response wrapper */
export interface PaginatedResult<T> {
  items: T[];
  total: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/** Generic API error */
export interface ApiError {
  message: string;
  code: string;
  field?: string;
}

/** GraphQL error response */
export interface GraphQLErrorResponse {
  errors: ApiError[];
}
