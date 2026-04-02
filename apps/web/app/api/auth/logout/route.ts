import { NextResponse } from 'next/server';
import { REFRESH_TOKEN_COOKIE } from '@/lib/auth/cookies';

export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete(REFRESH_TOKEN_COOKIE);
  return response;
}
