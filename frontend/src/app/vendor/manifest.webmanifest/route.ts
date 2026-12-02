import { NextResponse } from 'next/server';

const manifest = {
  id: '/vendor/',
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
  icons: [
    { src: '/icons/vendor-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/icons/vendor-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/icons/vendor-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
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
