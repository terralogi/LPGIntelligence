import { NextResponse } from 'next/server';

import { clearAuthCookie } from '@/lib/auth-server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST() {
  return clearAuthCookie(NextResponse.json({ ok: true }));
}
