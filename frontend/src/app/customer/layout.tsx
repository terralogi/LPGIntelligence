import { headers } from 'next/headers';

import { LiveNotConnected } from '@/components/mode/LiveNotConnected';
import { getAppMode } from '@/lib/app-mode-server';

// Customer onboarding is a public preview; other customer surfaces are not
// wired to live data yet.
const PUBLIC_CUSTOMER_PATHS = ['/customer/onboarding'];

function isPublicCustomerPath(pathname: string) {
  if (pathname === '/customer') return true;
  return PUBLIC_CUSTOMER_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  const pathname = headers().get('x-pathname') ?? '';

  if (getAppMode() === 'live' && !isPublicCustomerPath(pathname)) {
    return <LiveNotConnected area="customer app" />;
  }
  return <>{children}</>;
}
