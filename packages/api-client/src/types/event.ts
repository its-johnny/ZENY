// Event types for Relay connections

import type { Connection, Edge, PageInfo } from './connection';

// Re-export base types for convenience
export type { Connection, Edge, PageInfo };

// Event node type (what each edge points to)
export interface EventNode {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  tags: string[];
  startDate: string;
  endDate: string | null;
  visibility: string;
  company: {
    id: string;
    name: string;
  } | null;
  venue: {
    id: string;
    name: string;
    address: string | null;
  } | null;
}

export interface EventEdge extends Edge<EventNode> {}

export interface EventConnection extends Connection<EventEdge> {}