// Ticket types for Relay connections

import type { Connection, Edge, PageInfo } from './connection';

// Re-export base types for convenience
export type { Connection, Edge, PageInfo };

// Ticket node type (what each edge points to)
export interface TicketNode {
  id: string;
  eventId: string;
  userId: string;
  status: string;
}

export interface TicketEdge extends Edge<TicketNode> {}

export interface TicketConnection extends Connection<TicketEdge> {}
