export type AppMode = 'demo' | 'live';

export const MODE_COOKIE = 'lpgintel.mode';
export const DEMO_STORAGE_PREFIX = 'lpgintelligence:demo:v1:';
export const LIVE_STORAGE_PREFIX = 'lpgintelligence:live:v1:';

export function parseAppMode(value: string | undefined | null): AppMode | null {
  return value === 'demo' || value === 'live' ? value : null;
}

export function defaultAppMode(): AppMode {
  const configured = parseAppMode(
    process.env.APP_MODE ?? process.env.NEXT_PUBLIC_APP_MODE,
  );
  if (configured) return configured;
  // Public/live entry is the default. Demo is opt-in via /demo or an explicit
  // APP_MODE=demo deployment; live mode must never fall back to sample data.
  return 'live';
}
