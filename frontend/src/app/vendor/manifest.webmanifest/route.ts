import { NextResponse } from 'next/server';

export function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const appId = new URL('/vendor/', origin).href;
  const manifest = {
    id: appId,
    name: 'LPGINTELLIGENCE Vendor',
    short_name: 'LPG Vendor',
    description:
      'Order LPG stock, track deliveries and manage cylinders for your gas shop.',
    start_url: '/vendor/home',
    scope: '/vendor/',
    display: 'standalone',
    orientation: 'portrait',
    theme_color: '#1B4578',
    background_color: '#F5F7FA',
    lang: 'en-KE',
    categories: ['business', 'productivity'],
    related_applications: [
      {
        platform: 'webapp',
        url: new URL('/vendor/manifest.webmanifest', origin).href,
        id: appId,
      },
    ],
    icons: [
      { src: '/icons/vendor-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/vendor-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/vendor-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };

  return NextResponse.json(manifest, {
    headers: {
      'Content-Type': 'application/manifest+json',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
