import { NextResponse } from 'next/server';

const manifest = {
  id: '/distributor/',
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
  icons: [
    { src: '/icons/distributor-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/icons/distributor-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/icons/distributor-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};

export function GET() {
  return NextResponse.json(manifest, {
    headers: {
      'Content-Type': 'application/manifest+json',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
