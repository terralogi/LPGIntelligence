import { NextResponse } from 'next/server';
import { getAppMode } from '@/lib/app-mode-server';

export const dynamic = 'force-dynamic';

export function GET() {
  return NextResponse.json({
    mode: getAppMode(),
    environment:
      process.env.APP_ENVIRONMENT ??
      (process.env.NODE_ENV === 'production' ? 'production' : 'development'),
    release: process.env.APP_RELEASE ?? 'dev',
    demoModeConfigured: process.env.APP_MODE === 'demo',
  });
}
