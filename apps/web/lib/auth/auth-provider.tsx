'use client';

import { useEffect } from 'react';
import { setWebAccessToken } from '@/lib/apollo/client';
import { useAuthStore } from './token-store';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { accessToken, setAuth, clearAuth } = useAuthStore();

  useEffect(() => {
    if (!accessToken) {
      fetch('/api/auth/refresh', { method: 'POST' })
        .then((res) => {
          if (res.ok) return res.json();
          throw new Error('Refresh failed');
        })
        .then((data: { accessToken: string; user: { id: string; email: string; username: string; globalRole: string } }) => {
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
