/**
 * Patches browser fetch + installs unhandledrejection handlers before React boots.
 * Import this module once from the root layout (side effect only).
 */
import { isBenignLocalDevRejection } from '@/lib/utils/dev-rejection';

if (typeof window !== 'undefined') {
  const w = window as Window & { __zenyBrowserGuardInstalled?: boolean };
  if (!w.__zenyBrowserGuardInstalled) {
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

    window.addEventListener(
      'error',
      (event: ErrorEvent) => {
        if (event.error && isBenignLocalDevRejection(event.error)) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      },
      true,
    );
  }
}
