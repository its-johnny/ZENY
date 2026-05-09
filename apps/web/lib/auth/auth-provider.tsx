'use client';

import { useEffect } from 'react';
import { setWebAccessToken } from '@/lib/apollo/client';
import { useAuthStore } from './token-store';
import { fetchRefresh } from './refresh-lock';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { accessToken, setAuth, clearAuth } = useAuthStore();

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
