import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { Inter } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { ApolloAppProvider } from '@/lib/apollo';
import { PwaInstallProvider } from '@/components/pwa/PwaInstallProvider';
import { AppModeProvider } from '@/components/mode/AppModeProvider';
import { PortalDataProvider } from '@/lib/data/DataProvider';
import { DemoModeBanner } from '@/components/mode/DemoModeBanner';
import { ResetDemoDialog } from '@/components/mode/ResetDemoDialog';
import { getAppMode } from '@/lib/app-mode-server';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: {
    default: 'LPGINTELLIGENCE · LPG Distribution Platform',
    template: '%s · LPGINTELLIGENCE',
  },
  description:
    'Multi-platform LPG distribution coordination for Kenya — vendor ordering, distributor delivery and regulator-grade compliance.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#1B4578',
};

const PUBLIC_LIVE_PATHS = new Set(['/', '/platforms', '/demo']);

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const pathname = headers().get('x-pathname') ?? '';
  const mode = PUBLIC_LIVE_PATHS.has(pathname) ? 'live' : getAppMode();

  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-background font-sans">
        <Script id="pwa-install-capture" strategy="beforeInteractive">
          {`window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__lpgDeferredInstallPrompt=e;});`}
        </Script>
        <AppModeProvider mode={mode}>
          <PortalDataProvider>
            <DemoModeBanner />
            <ResetDemoDialog />
            <PwaInstallProvider>
              <ApolloAppProvider>{children}</ApolloAppProvider>
            </PwaInstallProvider>
          </PortalDataProvider>
        </AppModeProvider>
      </body>
    </html>
  );
}
