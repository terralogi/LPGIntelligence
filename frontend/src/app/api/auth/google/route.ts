import { NextResponse } from 'next/server';

import {
  GOOGLE_AUTH_MUTATION,
  setAuthCookie,
} from '@/lib/auth-server';
import { graphqlFetch } from '@/lib/graphql-server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const credential = String(body?.credential ?? body?.idToken ?? '');

  if (!credential) {
    return NextResponse.json(
      { error: 'Google did not return a credential.' },
      { status: 400 },
    );
  }

  try {
    const data = await graphqlFetch<{ googleAuth: { token: string } }>(
      GOOGLE_AUTH_MUTATION,
      { idToken: credential },
    );
    return setAuthCookie(NextResponse.json({ ok: true }), data.googleAuth.token, 'live');
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Google sign-in failed.' },
      { status: 401 },
    );
  }
}
