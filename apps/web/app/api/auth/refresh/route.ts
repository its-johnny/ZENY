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

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

  if (!refreshToken) {
    return NextResponse.json({ error: 'No refresh token' }, { status: 401 });
  }

  const refreshTimeoutMs = process.env.NODE_ENV !== 'production' ? 15000 : 8000;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), refreshTimeoutMs);
  const startedAt = Date.now();

  try {
    const { data } = await apolloClient.mutate({
      mutation: REFRESH_TOKEN_MUTATION,
      variables: { refreshToken },
      context: {
        fetchOptions: {
          signal: controller.signal,
        },
      },
    });
    const payload = data as RefreshTokenPayload | undefined;

    if (!payload?.refreshToken) {
      return NextResponse.json({ error: 'Refresh failed' }, { status: 401 });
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
      error instanceof Error &&
      (error.name === 'AbortError' || error.message.includes('aborted'));
    if (process.env.NODE_ENV !== 'production') {
      if (isTimeout) {
        console.warn(`[auth/refresh] timed out after ${refreshTimeoutMs}ms`);
      } else if (elapsedMs > 2000) {
        console.warn(`[auth/refresh] failed after ${elapsedMs}ms`);
      }
    }
    return NextResponse.json({ error: 'Refresh failed' }, { status: 401 });
  } finally {
    clearTimeout(timeoutId);
  }
}
