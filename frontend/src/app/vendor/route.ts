import { NextResponse } from 'next/server';

import { getSessionUser, getSessionVendor } from '@/lib/auth-server';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.redirect(new URL('/vendor/signin', origin));
  }

  const vendor = await getSessionVendor();
  if (!vendor) {
    return NextResponse.redirect(new URL('/vendor/onboarding', origin));
  }

  return NextResponse.redirect(new URL('/vendor/home', origin));
}
