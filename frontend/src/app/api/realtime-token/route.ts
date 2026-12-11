import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

import { TOKEN_COOKIE } from '@/lib/auth';
import { graphqlFetch } from '@/lib/graphql-server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const REALTIME_TOKEN_QUERY = `
  query RealtimeToken {
    realtimeToken
  }
`;

/**
 * Mint a Supabase-signed JWT for Realtime.
 *
 * The Django JWT stays in an httpOnly cookie; this BFF route exchanges it
 * server-side for a short-lived Supabase token carrying the scoped RLS claims.
 * Returns `{ token: null }` when Realtime is unconfigured or the session is
 * missing, so clients can fall back to polling / manual refresh.
 */
export async function GET() {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ token: null }, { status: 401 });
  }

  try {
    const data = await graphqlFetch<{ realtimeToken: string | null }>(
      REALTIME_TOKEN_QUERY,
      undefined,
      token,
    );
    return NextResponse.json(
      { token: data.realtimeToken },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json({ token: null }, { status: 502 });
  }
}
