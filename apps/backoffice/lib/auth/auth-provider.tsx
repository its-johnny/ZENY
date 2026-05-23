'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { setBackofficeAccessToken } from '@/lib/apollo/client';
import { useAuthStore } from './token-store';
import { isAllowedRole } from './roles';
import { refreshWithRetry } from './refresh-with-retry';

/**
 * AuthProvider — runs on every page load.
 *
 * 1. If no access token in memory, attempts a silent refresh via the
 *    httpOnly refresh-token cookie (up to 3 retries with 1s intervals).
 * 2. After a successful refresh, checks that the user has SUPERADMIN or
 *    SUPPORT role. If not, redirects to /unauthorized.
 * 3. If the refresh fails after all retries (no cookie or expired),
 *    clears auth state and redirects to /login (unless already on a public route).
 */

const PUBLIC_PATHS = ['/login', '/unauthorized'];

export function AuthProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const { accessToken, user, setAuth, clearAuth } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const refreshingRef = useRef(false);
  const [isInitialized, setIsInitialized] = useState(!!accessToken);

  useEffect(() => {
    const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

    if (accessToken) {
      // Token already in memory — verify role
      if (!isPublic && user && !isAllowedRole(user.globalRole)) {
        router.replace('/unauthorized');
      }
      setBackofficeAccessToken(accessToken);
      setIsInitialized(true);
      return;
    }

    // Prevent concurrent refresh attempts
    if (refreshingRef.current) return;
    refreshingRef.current = true;

    // No token in memory — attempt silent refresh with retry
    refreshWithRetry()
      .then((data) => {
        // Role guard on refresh (Requirement 18.2, 18.6)
        if (!isAllowedRole(data.user.globalRole)) {
          clearAuth();
          setBackofficeAccessToken(null);
          router.replace('/unauthorized');
          return;
        }
        setAuth(data.accessToken, data.user);
        setBackofficeAccessToken(data.accessToken);
        setIsInitialized(true);
      })
      .catch(() => {
        // All retries exhausted — clear state and redirect (Requirement 18.5)
        clearAuth();
        setBackofficeAccessToken(null);
        if (!isPublic) {
          router.replace('/login');
        } else {
          setIsInitialized(true);
        }
      })
      .finally(() => {
        refreshingRef.current = false;
      });
  }, [accessToken, user, pathname, setAuth, clearAuth, router]);

  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));
  const shouldRender = isPublic || isInitialized;

  if (!shouldRender) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return <>{children}</>;
}
