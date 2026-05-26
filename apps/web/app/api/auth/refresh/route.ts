import { NextRequest, NextResponse } from 'next/server';
import { apolloClient, REFRESH_TOKEN_MUTATION } from '@zeny/api-client';
import { REFRESH_TOKEN_COOKIE } from '@/lib/auth/cookies';
import { REFRESH_TOKEN_COOKIE_OPTIONS } from '@/lib/security/csrf';

type RefreshTokenPayload = {
  refreshToken?: {
    accessToken: string;
    refreshToken: string;
    user: {
      id: string;
      email: string;
      username: string;
      globalRole: string;
      [key: string]: any;
    };
  };
};

/** Clears stale HttpOnly refresh cookie so the client does not retry on every page load. */
function refreshUnauthorized(message: string): NextResponse {
  const response = NextResponse.json({ error: message }, { status: 401 });
  response.cookies.delete(REFRESH_TOKEN_COOKIE);
  return response;
}

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

  if (!refreshToken) {
    return refreshUnauthorized('No refresh token');
  }

  const refreshTimeoutMs = process.env.NODE_ENV !== 'production' ? 5000 : 8000;
  const startedAt = Date.now();

  try {
    const mutatePromise = apolloClient.mutate({
      mutation: REFRESH_TOKEN_MUTATION,
      variables: { refreshToken },
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Refresh timeout')), refreshTimeoutMs);
    });

    const { data } = await Promise.race([mutatePromise, timeoutPromise]);
    const payload = data as RefreshTokenPayload | undefined;

    if (!payload?.refreshToken) {
      return refreshUnauthorized('Refresh failed');
    }

    const rawUser = payload.refreshToken.user;
    const user = {
      ...rawUser,
      role: rawUser.globalRole,
    };

    const response = NextResponse.json({
      accessToken: payload.refreshToken.accessToken,
      user,
    });

    response.cookies.set(
      REFRESH_TOKEN_COOKIE,
      payload.refreshToken.refreshToken,
      REFRESH_TOKEN_COOKIE_OPTIONS
    );

    const elapsedMs = Date.now() - startedAt;
    if (process.env.NODE_ENV !== 'production' && elapsedMs > 2000) {
      console.warn(`[auth/refresh] slow refresh: ${elapsedMs}ms`);
    }

    return response;
  } catch (error) {
    const elapsedMs = Date.now() - startedAt;
    const isTimeout =
      error instanceof Error && error.message.includes('Refresh timeout');
    if (process.env.NODE_ENV !== 'production') {
      if (isTimeout) {
        console.warn(`[auth/refresh] timed out after ${refreshTimeoutMs}ms`);
      } else if (elapsedMs > 2000) {
        console.warn(`[auth/refresh] failed after ${elapsedMs}ms`);
      }
    }
    return refreshUnauthorized('Refresh failed');
  }
}
