import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

import { TOKEN_COOKIE } from '@/lib/auth';
import { BACKEND_GRAPHQL_URL } from '@/lib/graphql-server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: Request) {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  const body = await request.text();

  try {
    const upstream = await fetch(BACKEND_GRAPHQL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `JWT ${token}` } : {}),
      },
      body,
      cache: 'no-store',
    });

    const text = await upstream.text();
    return new NextResponse(text, {
      status: upstream.status,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return NextResponse.json(
      { errors: [{ message: 'The backend is unavailable. Please try again.' }] },
      { status: 502 },
    );
  }
}
