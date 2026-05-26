/** Decode Absinthe Relay global ticket IDs (`Ticket:uuid`) or pass through raw UUIDs. */
export function parseRelayTicketId(globalOrRawId: string): string {
  try {
    const decoded = atob(globalOrRawId);
    const colon = decoded.indexOf(':');
    if (colon >= 0) {
      const id = decoded.slice(colon + 1);
      if (id.length > 0) return id;
    }
  } catch {
    // Not a Relay global ID — treat as raw UUID.
  }
  return globalOrRawId;
}

/** Short human-friendly ticket code for list cards (never the full QR hash). */
export function formatTicketDisplayCode(globalOrRawId: string): string {
  const raw = parseRelayTicketId(globalOrRawId);
  return raw.replace(/-/g, '').slice(-8).toUpperCase();
}
