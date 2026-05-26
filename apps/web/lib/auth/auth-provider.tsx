'use client';

import { useEffect } from 'react';
import { setWebAccessToken } from '@/lib/apollo/client';
import { useAuthStore } from './token-store';
import { fetchRefresh } from './refresh-lock';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { accessToken, setAuth, clearAuth } = useAuthStore();

  useEffect(() => {
    if (typeof window === 'undefined' || process.env.NODE_ENV === 'production') {
      return;
    }

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      if (
        reason &&
        (reason.name === 'AbortError' ||
          (typeof reason.message === 'string' && reason.message.includes('user aborted')))
      ) {
        event.preventDefault();
      }
    };

    window.addEventListener('unhandledrejection', onUnhandledRejection);
    return () => window.removeEventListener('unhandledrejection', onUnhandledRejection);
  }, []);

  useEffect(() => {
    if (!accessToken) {
      fetchRefresh()
        .then((data) => {
          setAuth(data.accessToken, data.user);
          setWebAccessToken(data.accessToken);
        })
        .catch(() => {
          clearAuth();
          setWebAccessToken(null);
        });
    } else {
      setWebAccessToken(accessToken);
    }
  }, [accessToken, setAuth, clearAuth]);

  return <>{children}</>;
}
