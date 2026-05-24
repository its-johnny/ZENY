'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { LOGIN_MUTATION, LOGOUT_MUTATION } from '@zeny/api-client';
import { useAuthStore } from '@/lib/auth/token-store';
import { setWebAccessToken as setBackofficeAccessToken, webApolloClient as backofficeApolloClient } from '@/lib/apollo/client';
import { Role } from '@zeny/types';
import { isAllowedRole } from './roles';
export { isAllowedRole, ALLOWED_ROLES } from './roles';
export type { AllowedRole } from './roles';

interface LoginInput {
  email: string;
  password: string;
}

interface LoginResult {
  success: boolean;
  error?: string;
}

export function useAuth() {
  const router = useRouter();
  const { setAuth, clearAuth, user } = useAuthStore();

  const login = useCallback(
    async ({ email, password }: LoginInput): Promise<LoginResult> => {
      try {
        const { data } = await backofficeApolloClient.mutate({
          mutation: LOGIN_MUTATION,
          variables: { input: { email, password } },
        });

        const payload = (data as { login?: { accessToken: string; refreshToken: string; user: { id: string; email: string; username: string; globalRole: string } } })?.login;
        if (!payload) {
          return { success: false, error: 'Login failed. Please try again.' };
        }

        const { accessToken, refreshToken, user: loginUser } = payload;

        // Role guard — only SUPERADMIN and SUPPORT may access the backoffice
        if (!isAllowedRole(loginUser.globalRole)) {
          return {
            success: false,
            error: 'Access denied. This area requires SUPERADMIN or SUPPORT role.',
          };
        }

        // Persist refresh token in httpOnly cookie via API route
        await fetch('/api/auth/set-refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });

        const mappedUser = {
          ...loginUser,
          role: loginUser.globalRole as Role,
        };

        setAuth(accessToken, mappedUser);
        setBackofficeAccessToken(accessToken);

        return { success: true };
      } catch (err: unknown) {
        const gqlMessage = extractGqlError(err);
        const message =
          err instanceof Error ? err.message : 'An unexpected error occurred.';
        return { success: false, error: gqlMessage ?? message };
      }
    },
    [setAuth],
  );

  const logout = useCallback(async () => {
    try {
      await backofficeApolloClient.mutate({ mutation: LOGOUT_MUTATION });
    } catch {
      // Best-effort server-side logout
    }
    await fetch('/api/auth/logout', { method: 'POST' });
    clearAuth();
    setBackofficeAccessToken(null);
    router.push('/login');
  }, [clearAuth, router]);

  return { login, logout, user };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function extractGqlError(err: unknown): string | null {
  if (
    err !== null &&
    typeof err === 'object' &&
    'graphQLErrors' in err &&
    Array.isArray((err as { graphQLErrors: unknown[] }).graphQLErrors) &&
    (err as { graphQLErrors: { message: string }[] }).graphQLErrors.length > 0
  ) {
    return (err as { graphQLErrors: { message: string }[] }).graphQLErrors[0].message;
  }
  return null;
}
