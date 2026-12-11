import { NextResponse, type NextRequest } from 'next/server';
import { TOKEN_COOKIE } from '@/lib/auth';
import { roleFromPathname } from '@/lib/workspaces';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const role = roleFromPathname(pathname);

  if (role) {
    const token = request.cookies.get(TOKEN_COOKIE)?.value;
    if (!token) {
      const url = request.nextUrl.clone();
      url.pathname = `/dashboard/signin/${role}`;
      url.search = '';
      return NextResponse.redirect(url);
    }
  }

  // Layouts cannot read the pathname directly; forward it so the root layout
  // can keep public pages live and the workspace layout can enforce roles.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-pathname', pathname);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  // All pages except Next internals, API routes and static files with extensions.
  matcher: ['/((?!api|_next|icons|.*\\..*).*)'],
};
