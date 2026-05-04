'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { setBackofficeAccessToken } from '@/lib/apollo/client';
import { useAuthStore } from './token-store';
import { isAllowedRole } from './roles';

/**
 * AuthProvider — runs on every page load.
 *
 * 1. If no access token in memory, attempts a silent refresh via the
 *    httpOnly refresh-token cookie.
 * 2. After a successful refresh, checks that the user has SUPERADMIN or
 *    SUPPORT role. If not, redirects to /unauthorized.
 * 3. If the refresh fails (no cookie or expired), redirects to /login
 *    (unless already on a public route).
 */

const PUBLIC_PATHS = ['/login', '/unauthorized'];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { accessToken, user, setAuth, clearAuth } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

    if (accessToken) {
      // Token already in memory — verify role
      if (!isPublic && user && !isAllowedRole(user.globalRole)) {
        router.replace('/unauthorized');
      }
      setBackofficeAccessToken(accessToken);
      return;
    }

    // No token in memory — attempt silent refresh
    fetch('/api/auth/refresh', { method: 'POST' })
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error('Refresh failed');
      })
      .then(
        (data: {
          accessToken: string;
          user: { id: string; email: string; username: string; globalRole: string };
        }) => {
          // Role guard on refresh
          if (!isAllowedRole(data.user.globalRole)) {
            clearAuth();
            setBackofficeAccessToken(null);
            router.replace('/unauthorized');
            return;
          }
          setAuth(data.accessToken, data.user);
          setBackofficeAccessToken(data.accessToken);
        },
      )
      .catch(() => {
        clearAuth();
        setBackofficeAccessToken(null);
        if (!isPublic) {
          router.replace('/login');
        }
      });
  }, [accessToken, user, pathname, setAuth, clearAuth, router]);

  return <>{children}</>;
}
