/**
 * Module-scoped session bootstrap so React Strict Mode remounts do not
 * fire duplicate /api/auth/refresh calls (single-use refresh tokens).
 */

export type SessionBootstrapResult = 'authenticated' | 'anonymous';

let bootstrapPromise: Promise<SessionBootstrapResult> | null = null;
let bootstrapResult: SessionBootstrapResult | null = null;
/** Set during bootstrap from GET /api/auth/session (zeny_refresh_token only). */
let webRefreshCookiePresent = false;

export function setWebRefreshCookiePresent(hasCookie: boolean): void {
  webRefreshCookiePresent = hasCookie;
}

export function hasWebRefreshCookie(): boolean {
  return webRefreshCookiePresent;
}

export function beginSessionBootstrap(
  run: () => Promise<SessionBootstrapResult>,
): Promise<SessionBootstrapResult> {
  if (bootstrapResult) {
    return Promise.resolve(bootstrapResult);
  }

  if (!bootstrapPromise) {
    bootstrapPromise = run()
      .then((result) => {
        bootstrapResult = result;
        return result;
      })
      .finally(() => {
        bootstrapPromise = null;
      });
  }

  return bootstrapPromise;
}

export function waitForSessionBootstrap(): Promise<SessionBootstrapResult> {
  if (bootstrapResult) {
    return Promise.resolve(bootstrapResult);
  }

  if (bootstrapPromise) {
    return bootstrapPromise;
  }

  return Promise.resolve('anonymous');
}

export function markSessionAuthenticated(): void {
  bootstrapResult = 'authenticated';
  bootstrapPromise = null;
}

export function markSessionAnonymous(): void {
  bootstrapResult = 'anonymous';
  bootstrapPromise = null;
}

/** @internal test helper */
export function resetSessionBootstrapState(): void {
  bootstrapPromise = null;
  bootstrapResult = null;
  webRefreshCookiePresent = false;
}
