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

export function fetchRefresh(): Promise<RefreshResult> {
  if (inflight) return inflight;

  inflight = fetch('/api/auth/refresh', { method: 'POST' })
    .then((res) => {
      if (!res.ok) throw new Error('Refresh failed');
      return res.json() as Promise<RefreshResult>;
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
}
