import { NextResponse, type NextRequest } from 'next/server';
import {
  DEMO_USER_COOKIE,
  getUserById,
  roleFromPathname,
} from '@/lib/workspaces';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const role = roleFromPathname(pathname);
  if (!role) return NextResponse.next();

  const raw = request.cookies.get(DEMO_USER_COOKIE)?.value;
  let userId: string | null = null;
  if (raw) {
    try {
      userId = decodeURIComponent(raw);
    } catch {
      userId = raw;
    }
  }

  const user = getUserById(userId);
  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = '/dashboard';
    url.search = '';
    return NextResponse.redirect(url);
  }

  if (!user.memberships.includes(role)) {
    const url = request.nextUrl.clone();
    url.pathname = '/dashboard';
    url.search = '';
    url.searchParams.set('denied', '1');
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*'],
};
