// Venue types for Relay connections

import type { Connection, Edge, PageInfo } from './connection';

// Re-export base types for convenience
export type { Connection, Edge, PageInfo };

// Venue node type (what each edge points to)
export interface VenueNode {
  id: string;
  name: string;
  address: string | null;
  capacity: number | null;
  layoutType: string | null;
}

export interface VenueEdge extends Edge<VenueNode> {}

export interface VenueConnection extends Connection<VenueEdge> {}