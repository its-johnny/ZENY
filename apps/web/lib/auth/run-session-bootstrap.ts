import { setAuthToken } from '@zeny/api-client';
import { fetchRefresh } from './refresh-lock';
import { beginSessionBootstrap, setWebRefreshCookiePresent } from './session-bootstrap';
import { useAuthStore } from './token-store';

async function hasRefreshCookie(): Promise<boolean> {
  try {
    const response = await fetch('/api/auth/session', { cache: 'no-store' });
    if (!response.ok) return false;
    const data = (await response.json()) as { hasRefreshToken?: boolean };
    return Boolean(data.hasRefreshToken);
  } catch {
    return false;
  }
}

/**
 * Starts session bootstrap as early as possible (module import) so Apollo queries
 * do not race ahead and call /api/auth/refresh without a web refresh cookie.
 */
export function runSessionBootstrap(): void {
  if (typeof window === 'undefined') {
    return;
  }

  void beginSessionBootstrap(async () => {
    const canRefresh = await hasRefreshCookie();
    setWebRefreshCookiePresent(canRefresh);

    if (!canRefresh) {
      useAuthStore.getState().clearAuth();
      setAuthToken(null);
      return 'anonymous';
    }

    try {
      const data = await fetchRefresh();
      useAuthStore.getState().setAuth(data.accessToken, data.user);
      setAuthToken(data.accessToken);
      return 'authenticated';
    } catch {
      setWebRefreshCookiePresent(false);
      useAuthStore.getState().clearAuth();
      setAuthToken(null);
      return 'anonymous';
    }
  });
}
