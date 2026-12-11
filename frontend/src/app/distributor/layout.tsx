import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { DistributorShell } from '@/components/mobile/DistributorShell';
import { DriverLiveGate } from '@/components/driver/DriverLiveGate';
import { getAppMode } from '@/lib/app-mode-server';

// Onboarding and install guides are public entry points, even in live mode.
const PUBLIC_DISTRIBUTOR_PATHS = [
  '/distributor/onboarding',
  '/distributor/signup',
  '/distributor/signin',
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
    default: 'Driver',
    template: '%s · LPGINTEL Driver',
  },
  applicationName: 'LPGINTEL Driver',
  manifest: '/distributor/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'LPGINTEL Driver',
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
    return <DriverLiveGate>{children}</DriverLiveGate>;
  }
  return <DistributorShell>{children}</DistributorShell>;
}
