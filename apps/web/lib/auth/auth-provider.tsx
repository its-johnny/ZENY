'use client';

import { useEffect } from 'react';
import { setWebAccessToken } from '@/lib/apollo/client';
import { isBenignLocalDevRejection } from '@/lib/utils/dev-rejection';
import { useAuthStore } from './token-store';
import { fetchRefresh } from './refresh-lock';
import { beginSessionBootstrap } from './session-bootstrap';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { accessToken, setAuth, clearAuth, setAuthReady } = useAuthStore();

  useEffect(() => {
    if (typeof window === 'undefined' || process.env.NODE_ENV === 'production') {
      return;
    }

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (isBenignLocalDevRejection(event.reason)) {
        event.preventDefault();
      }
    };

    window.addEventListener('unhandledrejection', onUnhandledRejection);
    return () => window.removeEventListener('unhandledrejection', onUnhandledRejection);
  }, []);

  useEffect(() => {
    if (accessToken) {
      setWebAccessToken(accessToken);
      setAuthReady(true);
      return;
    }

    let cancelled = false;

    void beginSessionBootstrap(async () => {
      try {
        const data = await fetchRefresh();
        if (cancelled) {
          return 'anonymous';
        }
        setAuth(data.accessToken, data.user);
        setWebAccessToken(data.accessToken);
        return 'authenticated';
      } catch {
        if (!cancelled) {
          clearAuth();
          setWebAccessToken(null);
        }
        return 'anonymous';
      }
    }).finally(() => {
      if (!cancelled) {
        setAuthReady(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [accessToken, setAuth, clearAuth, setAuthReady]);

  return <>{children}</>;
}
