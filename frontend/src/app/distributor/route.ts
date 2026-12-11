import { NextResponse } from 'next/server';

import { getSessionDriver, getSessionUser } from '@/lib/auth-server';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.redirect(new URL('/distributor/signin', origin));
  }

  const driver = await getSessionDriver();
  if (!driver) {
    return NextResponse.redirect(new URL('/distributor/onboarding', origin));
  }
  if (!driver.distributor) {
    return NextResponse.redirect(new URL('/distributor/profile', origin));
  }

  const target = driver.isApproved ? '/distributor/routes' : '/distributor/pending';
  return NextResponse.redirect(new URL(target, origin));
}
