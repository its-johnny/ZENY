export interface ZenyQrPayload {
  ticketId: string;
  eventId: string;
  totp: string;
}

export type QrParseFailureReason = 'foreign_qr' | 'malformed_qr';

export type QrParseResult =
  | { ok: true; payload: ZenyQrPayload }
  | { ok: false; reason: QrParseFailureReason };

const FOREIGN_PREFIXES = ['http://', 'https://', 'WIFI:', 'BEGIN:VCARD', 'MATMSG:', 'SMSTO:', 'TEL:'];

function looksLikeForeignPayload(raw: string): boolean {
  const trimmed = raw.trim();
  const upper = trimmed.toUpperCase();

  if (FOREIGN_PREFIXES.some((prefix) => upper.startsWith(prefix))) {
    return true;
  }

  // Common retail / payment QR payloads (plain text, not ZENY JSON).
  if (/^[0-9]{8,}$/.test(trimmed)) return true;

  return false;
}

/** Parses and validates a ZENY ticket QR payload; rejects unrelated QR codes early. */
export function parseZenyQrPayload(raw: string): QrParseResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, reason: 'malformed_qr' };
  }

  if (looksLikeForeignPayload(trimmed)) {
    return { ok: false, reason: 'foreign_qr' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, reason: 'foreign_qr' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, reason: 'foreign_qr' };
  }

  const record = parsed as Record<string, unknown>;
  const ticketId = record.ticketId;
  const eventId = record.eventId;
  const totp = record.totp;

  if (typeof ticketId !== 'string' || typeof eventId !== 'string' || typeof totp !== 'string') {
    return { ok: false, reason: 'foreign_qr' };
  }

  if (!/^\d{6}$/.test(totp)) {
    return { ok: false, reason: 'malformed_qr' };
  }

  return {
    ok: true,
    payload: { ticketId, eventId, totp },
  };
}
