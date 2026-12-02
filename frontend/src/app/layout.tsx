import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { ApolloAppProvider } from '@/lib/apollo';
import { PwaInstallProvider } from '@/components/pwa/PwaInstallProvider';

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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-background font-sans">
        <PwaInstallProvider>
          <ApolloAppProvider>{children}</ApolloAppProvider>
        </PwaInstallProvider>
      </body>
    </html>
  );
}
