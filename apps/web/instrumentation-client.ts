/**
 * Runs in the browser before React hydration (Next.js instrumentation hook).
 * Suppresses benign AbortError noise from navigation and cancelled fetches.
 */
import { isBenignLocalDevRejection } from '@/lib/utils/dev-rejection';

export function register() {
  if (typeof window === 'undefined') {
    return;
  }

  const w = window as Window & { __zenyBrowserGuardInstalled?: boolean };
  if (w.__zenyBrowserGuardInstalled) {
    return;
  }
  w.__zenyBrowserGuardInstalled = true;

  const nativeFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) =>
    nativeFetch(input, init).catch((err: unknown) => {
      if (isBenignLocalDevRejection(err)) {
        return new Promise<Response>(() => {});
      }
      throw err;
    });

  window.addEventListener(
    'unhandledrejection',
    (event: PromiseRejectionEvent) => {
      if (isBenignLocalDevRejection(event.reason)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true,
  );
}
