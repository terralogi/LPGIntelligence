import { NextResponse } from 'next/server';

export function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const appId = new URL('/distributor/', origin).href;
  const manifest = {
    id: appId,
    name: 'LPGINTELLIGENCE Distributor',
    short_name: 'LPG Distributor',
    description:
      'Work assigned delivery routes, record cylinder exchanges and reconcile truck stock.',
    start_url: '/distributor/routes',
    scope: '/distributor/',
    display: 'standalone',
    orientation: 'portrait',
    theme_color: '#1B4578',
    background_color: '#F5F7FA',
    lang: 'en-KE',
    categories: ['business', 'productivity'],
    related_applications: [
      {
        platform: 'webapp',
        url: new URL('/distributor/manifest.webmanifest', origin).href,
        id: appId,
      },
    ],
    icons: [
      { src: '/icons/distributor-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/distributor-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/distributor-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };

  return NextResponse.json(manifest, {
    headers: {
      'Content-Type': 'application/manifest+json',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
