/**
 * REST client for the scanner endpoints (X-Scanner-Token header, no JWT).
 *
 * See SCANNER_BEHAVIOUR.md §11.
 */
import Constants from 'expo-constants';

const API_BASE =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/graphql$/, '') ??
  (Constants.expoConfig?.extra?.apiUrl as string | undefined)?.replace(/\/graphql$/, '') ??
  'http://localhost:4000';

export interface ActivateResponse {
  encryptedCache: string;
  channelToken: string;
  eventMeta: {
    eventId: string;
    eventName: string;
    tokenLabel: string;
    entranceZone: string | null;
  };
}

export interface VerifyResponse {
  result: 'valid' | 'already_used' | 'invalid';
  ticket?: { id: string; status: string; validatedAt: string | null };
}

export interface SyncEntry {
  id: string;
  ticketId: string;
  eventId: string;
  tokenId: string | null;
  deviceId: string;
  scannedAt: string;
  result: 'valid' | 'already_used' | 'not_in_cache';
}

export interface SyncResponse {
  results: { id: string; result: string }[];
  conflicts: { id: string; result: string }[];
}

async function postJson<T>(
  path: string,
  body: unknown,
  headers: Record<string, string> = {},
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new ScannerApiError(res.status, text || res.statusText);
  }
  return (await res.json()) as T;
}

async function getJson<T>(
  path: string,
  headers: Record<string, string> = {},
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { method: 'GET', headers });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new ScannerApiError(res.status, text || res.statusText);
  }
  return (await res.json()) as T;
}

export class ScannerApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ScannerApiError';
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// Activate
// ---------------------------------------------------------------------------

export async function activateScanner(
  token: string,
  deviceId: string,
): Promise<ActivateResponse> {
  return postJson<ActivateResponse>('/api/scanner/activate', { token, deviceId });
}

// ---------------------------------------------------------------------------
// Verify (online)
// ---------------------------------------------------------------------------

export async function verifyScan(
  rawToken: string,
  qrPayload: string,
): Promise<VerifyResponse> {
  return postJson<VerifyResponse>(
    '/api/scanner/verify',
    { qrPayload },
    { 'x-scanner-token': rawToken },
  );
}

// ---------------------------------------------------------------------------
// Sync (offline -> server)
// ---------------------------------------------------------------------------

export async function syncScans(
  rawToken: string,
  scans: SyncEntry[],
): Promise<SyncResponse> {
  return postJson<SyncResponse>(
    '/api/scanner/sync',
    { scans },
    { 'x-scanner-token': rawToken },
  );
}

// ---------------------------------------------------------------------------
// Cache refresh
// ---------------------------------------------------------------------------

export interface CacheRefreshResponse {
  encryptedCache: string;
}

export async function refreshCache(rawToken: string): Promise<CacheRefreshResponse> {
  return getJson<CacheRefreshResponse>(
    '/api/scanner/cache/refresh',
    { 'x-scanner-token': rawToken },
  );
}
