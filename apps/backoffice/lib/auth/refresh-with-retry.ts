/**
 * Silent refresh retry logic.
 *
 * Requirement 18.7: If a token refresh request fails due to network
 * unavailability, retry up to 3 times with 1-second intervals before
 * redirecting to the login page.
 */

export const MAX_REFRESH_RETRIES = 3;
export const REFRESH_RETRY_INTERVAL_MS = 1000;

/**
 * Attempts a single refresh call against the /api/auth/refresh endpoint.
 * Returns the response data on success, or throws on failure.
 */
async function attemptRefresh(): Promise<{
  accessToken: string;
  user: { id: string; email: string; username: string; globalRole: string };
}> {
  const res = await fetch('/api/auth/refresh', { method: 'POST' });
  if (!res.ok) throw new Error('Refresh failed');
  return res.json();
}

/**
 * Retries the refresh up to `maxRetries` times with `intervalMs` delay
 * between attempts.
 */
export async function refreshWithRetry(
  maxRetries: number = MAX_REFRESH_RETRIES,
  intervalMs: number = REFRESH_RETRY_INTERVAL_MS,
): Promise<{
  accessToken: string;
  user: { id: string; email: string; username: string; globalRole: string };
}> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await attemptRefresh();
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, intervalMs));
      }
    }
  }

  throw lastError;
}
