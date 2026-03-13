export interface TicketHashEntry {
  hash: string;
  tierName: string;
  holderName: string;
  seat?: string;
  isTransferred: boolean;
}

export interface ScannerHashCache {
  eventId: string;
  eventName: string;
  venueLabel: string;
  tokenLabel: string;
  tokenPrefix: string;
  entranceZone?: string;
  entries: TicketHashEntry[];
  generatedAt: Date;
  validUntil: Date;
  schemaVersion: string;
}
