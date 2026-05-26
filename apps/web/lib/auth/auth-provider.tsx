'use client';

import { useEffect, useRef } from 'react';
import { setWebAccessToken } from '@/lib/apollo/client';
import { useAuthStore } from './token-store';
import { fetchRefresh } from './refresh-lock';

function isLocalhostNetworkRejection(reason: unknown): boolean {
  if (!reason || typeof reason !== 'object') {
    return false;
  }

  const name = 'name' in reason && typeof reason.name === 'string' ? reason.name : '';
  const message =
    'message' in reason && typeof reason.message === 'string' ? reason.message : '';

  return (
    name === 'AbortError' ||
    message.includes('user aborted') ||
    message.includes('Failed to fetch') ||
    message.includes('NetworkError') ||
    message.toLowerCase().includes('network error')
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { accessToken, setAuth, clearAuth } = useAuthStore();
  const refreshAttemptedRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || process.env.NODE_ENV === 'production') {
      return;
    }

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (isLocalhostNetworkRejection(event.reason)) {
        event.preventDefault();
      }
    };

    window.addEventListener('unhandledrejection', onUnhandledRejection);
    return () => window.removeEventListener('unhandledrejection', onUnhandledRejection);
  }, []);

  useEffect(() => {
    if (accessToken) {
      setWebAccessToken(accessToken);
      return;
    }

    if (refreshAttemptedRef.current) {
      return;
    }

    refreshAttemptedRef.current = true;

    fetchRefresh()
      .then((data) => {
        setAuth(data.accessToken, data.user);
        setWebAccessToken(data.accessToken);
      })
      .catch(() => {
        clearAuth();
        setWebAccessToken(null);
      });
  }, [accessToken, setAuth, clearAuth]);

  return <>{children}</>;
}
