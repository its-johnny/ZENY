import { NextRequest, NextResponse } from 'next/server';
import { apolloClient, REFRESH_TOKEN_MUTATION } from '@zeny/api-client';
import { REFRESH_TOKEN_COOKIE } from '@/lib/auth/cookies';

type RefreshTokenPayload = {
  refreshToken?: {
    accessToken: string;
    refreshToken: string;
    user: unknown;
  };
};

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

  if (!refreshToken) {
    return NextResponse.json({ error: 'No refresh token' }, { status: 401 });
  }

  try {
    const { data } = await apolloClient.mutate({
      mutation: REFRESH_TOKEN_MUTATION,
      variables: { refreshToken },
    });
    const payload = data as RefreshTokenPayload | undefined;

    if (!payload?.refreshToken) {
      return NextResponse.json({ error: 'Refresh failed' }, { status: 401 });
    }

    const response = NextResponse.json({
      accessToken: payload.refreshToken.accessToken,
      user: payload.refreshToken.user,
    });

    response.cookies.set(REFRESH_TOKEN_COOKIE, payload.refreshToken.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });

    return response;
  } catch {
    return NextResponse.json({ error: 'Refresh failed' }, { status: 401 });
  }
}
