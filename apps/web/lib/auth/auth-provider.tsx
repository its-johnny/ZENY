'use client';

import { useEffect } from 'react';
import { setWebAccessToken } from '@/lib/apollo/client';
import { runSessionBootstrap } from './run-session-bootstrap';
import { useAuthStore } from './token-store';

runSessionBootstrap();

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { accessToken, setAuthReady } = useAuthStore();

  useEffect(() => {
    if (accessToken) {
      setWebAccessToken(accessToken);
    }
    setAuthReady(true);
  }, [accessToken, setAuthReady]);

  return <>{children}</>;
}
