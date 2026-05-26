/**
 * Shared refresh lock — prevents concurrent /api/auth/refresh calls.
 *
 * Both AuthProvider (on mount) and refreshLink (on UNAUTHENTICATED errors)
 * may attempt a silent refresh simultaneously when the page first loads.
 * Without coordination, both requests would carry the same (single-use)
 * refresh token cookie; only the first would succeed, leaving the other
 * with a revoked token and the app in a broken auth state.
 *
 * This module serialises refresh attempts: if a refresh is already in
 * flight, callers receive the same Promise rather than starting a new
 * HTTP request.
 */

import { Role } from '@zeny/types';

interface RefreshResult {
  accessToken: string;
  user: {
    id: string;
    email: string;
    username: string;
    globalRole: string;
    role: Role;
  };
}

let inflight: Promise<RefreshResult> | null = null;

async function doRefresh(): Promise<RefreshResult> {
  // No client AbortSignal — the route handler enforces its own timeout and
  // always returns 401/200. Aborting here caused unhandled AbortError noise in
  // Next.js dev when the server was still finishing the GraphQL refresh.
  let res: Response;
  try {
    res = await fetch('/api/auth/refresh', { method: 'POST' });
  } catch {
    throw new Error('Refresh failed: network');
  }

  if (!res.ok) throw new Error(`Refresh failed: ${res.status}`);
  return (await res.json()) as RefreshResult;
}

export function fetchRefresh(): Promise<RefreshResult> {
  if (inflight) return inflight;

  inflight = doRefresh().finally(() => {
    inflight = null;
  });

  // Always attach a silent rejection handler so the inflight promise can
  // never become an unhandled rejection if (for any reason) a caller forgot
  // to .catch() it. Callers still receive the rejection through their await.
  inflight.catch(() => {});

  return inflight;
}
