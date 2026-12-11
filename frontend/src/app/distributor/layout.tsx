import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { DistributorShell } from '@/components/mobile/DistributorShell';
import { LiveNotConnected } from '@/components/mode/LiveNotConnected';
import { getAppMode } from '@/lib/app-mode-server';

// Onboarding and install guides are public entry points, even in live mode.
const PUBLIC_DISTRIBUTOR_PATHS = [
  '/distributor/onboarding',
  '/distributor/pending',
  '/distributor/install',
];

function isPublicDistributorPath(pathname: string) {
  if (pathname === '/distributor') return true;
  return PUBLIC_DISTRIBUTOR_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export const metadata: Metadata = {
  title: {
    default: 'Distributor',
    template: '%s · LPGINTELLIGENCE Distributor',
  },
  applicationName: 'LPGINTELLIGENCE Distributor',
  manifest: '/distributor/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'LPGINTELLIGENCE Distributor',
  },
  icons: {
    icon: '/icons/distributor-192.png',
    apple: '/icons/distributor-192.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#1B4578',
};

export default function DistributorLayout({ children }: { children: React.ReactNode }) {
  const pathname = headers().get('x-pathname') ?? '';

  if (getAppMode() === 'live' && !isPublicDistributorPath(pathname)) {
    return <LiveNotConnected area="distributor app" />;
  }
  return <DistributorShell>{children}</DistributorShell>;
}
