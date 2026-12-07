import { NextResponse, type NextRequest } from 'next/server';
import { MODE_COOKIE } from '@/lib/app-mode';

export const dynamic = 'force-dynamic';

export function GET(request: NextRequest) {
  const requested = request.nextUrl.searchParams.get('next') ?? '/demo';
  const target = requested.startsWith('/') && !requested.startsWith('//') ? requested : '/demo';
  const response = NextResponse.redirect(new URL(target, request.url));
  response.cookies.set({
    name: MODE_COOKIE,
    value: 'demo',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60,
  });
  return response;
}
