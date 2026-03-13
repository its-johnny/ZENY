export interface PendingScan {
  id: string;
  hash: string;
  ticketId: string;
  eventId: string;
  tokenId: string;
  deviceId: string;
  scannedAt: Date;
  result: 'valid' | 'already_used' | 'not_in_cache';
  synced: boolean;
}
