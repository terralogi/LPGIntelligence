import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { VendorShell } from '@/components/mobile/VendorShell';
import { VendorLiveGate } from '@/components/vendor/VendorLiveGate';
import { getAppMode } from '@/lib/app-mode-server';

export const metadata: Metadata = {
  title: {
    default: 'Vendor',
    template: '%s · LPGINTEL Vendor',
  },
  applicationName: 'LPGINTEL Vendor',
  manifest: '/vendor/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'LPGINTEL Vendor',
  },
  icons: {
    icon: '/icons/vendor-192.png',
    apple: '/icons/vendor-192.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#1B4578',
};

// Setup and install guides are public entry points, even in live mode.
const PUBLIC_VENDOR_PATHS = [
  '/vendor/onboarding',
  '/vendor/signup',
  '/vendor/signin',
  '/vendor/install',
];

function isPublicVendorPath(pathname: string) {
  if (pathname === '/vendor') return true;
  return PUBLIC_VENDOR_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export default function VendorLayout({ children }: { children: React.ReactNode }) {
  const pathname = headers().get('x-pathname') ?? '';

  if (getAppMode() === 'live' && !isPublicVendorPath(pathname)) {
    return <VendorLiveGate>{children}</VendorLiveGate>;
  }
  return <VendorShell>{children}</VendorShell>;
}
