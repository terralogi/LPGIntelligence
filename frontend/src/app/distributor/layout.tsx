import type { Metadata, Viewport } from 'next';
import { DistributorShell } from '@/components/mobile/DistributorShell';
import { LiveNotConnected } from '@/components/mode/LiveNotConnected';
import { getAppMode } from '@/lib/app-mode-server';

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
  if (getAppMode() === 'live') return <LiveNotConnected area="distributor app" />;
  return <DistributorShell>{children}</DistributorShell>;
}
