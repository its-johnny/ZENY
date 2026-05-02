// Base Relay connection types
// Following GraphQL Cursor Connection Specification

export interface PageInfo {
  hasNextPage: boolean;
  endCursor: string | null;
}

export interface Edge<T> {
  node: T;
  cursor: string;
}

export interface Connection<E extends Edge<any>> {
  edges: E[];
  pageInfo: PageInfo;
}