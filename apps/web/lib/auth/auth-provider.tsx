'use client';

import { useEffect } from 'react';
import { setWebAccessToken } from '@/lib/apollo/client';
import { runSessionBootstrap } from './run-session-bootstrap';
import { useAuthStore } from './token-store';

runSessionBootstrap();

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const accessToken = useAuthStore((state) => state.accessToken);

  // Only mirror the in-memory access token into the Apollo client. `authReady`
  // is owned by the session bootstrap (setAuth/clearAuth); setting it here on
  // first mount would race ahead of the silent refresh and momentarily report
  // a logged-in user as anonymous (e.g. BackofficeAuthGate redirecting to /login).
  useEffect(() => {
    if (accessToken) {
      setWebAccessToken(accessToken);
    }
  }, [accessToken]);

  return <>{children}</>;
}
