import { NextResponse } from 'next/server';

import {
  DEMO_LOGIN_MUTATION,
  setAuthCookie,
} from '@/lib/auth-server';
import { graphqlFetch } from '@/lib/graphql-server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const accountKey = String(body?.accountKey ?? body?.key ?? '').trim();

  if (!accountKey) {
    return NextResponse.json({ error: 'Choose a demo account.' }, { status: 400 });
  }

  try {
    const data = await graphqlFetch<{ demoLogin: { token: string } }>(
      DEMO_LOGIN_MUTATION,
      { accountKey },
    );
    return setAuthCookie(NextResponse.json({ ok: true }), data.demoLogin.token, 'demo');
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Demo sign-in failed.' },
      { status: 401 },
    );
  }
}
