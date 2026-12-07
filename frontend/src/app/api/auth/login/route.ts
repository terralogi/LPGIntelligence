import { NextResponse } from 'next/server';

import {
  LOGIN_MUTATION,
  setAuthCookie,
} from '@/lib/auth-server';
import { graphqlFetch } from '@/lib/graphql-server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const username = String(body?.username ?? '').trim();
  const password = String(body?.password ?? '');

  if (!username || !password) {
    return NextResponse.json(
      { error: 'Enter your username/email and password.' },
      { status: 400 },
    );
  }

  try {
    const data = await graphqlFetch<{ login: { token: string } }>(LOGIN_MUTATION, {
      username,
      password,
    });
    return setAuthCookie(NextResponse.json({ ok: true }), data.login.token, 'live');
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Sign-in failed.' },
      { status: 401 },
    );
  }
}
