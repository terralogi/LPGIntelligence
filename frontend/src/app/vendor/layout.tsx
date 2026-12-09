import type { Metadata, Viewport } from 'next';
import { VendorShell } from '@/components/mobile/VendorShell';
import { VendorLiveGate } from '@/components/vendor/VendorLiveGate';
import { getAppMode } from '@/lib/app-mode-server';

export const metadata: Metadata = {
  title: {
    default: 'Vendor',
    template: '%s · LPGINTELLIGENCE Vendor',
  },
  applicationName: 'LPGINTELLIGENCE Vendor',
  manifest: '/vendor/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'LPGINTELLIGENCE Vendor',
  },
  icons: {
    icon: '/icons/vendor-192.png',
    apple: '/icons/vendor-192.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#1B4578',
};

export default function VendorLayout({ children }: { children: React.ReactNode }) {
  if (getAppMode() === 'live') {
    return <VendorLiveGate>{children}</VendorLiveGate>;
  }
  return <VendorShell>{children}</VendorShell>;
}
