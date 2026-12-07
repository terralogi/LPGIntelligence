import { cookies } from 'next/headers';
import { defaultAppMode, MODE_COOKIE, parseAppMode, type AppMode } from '@/lib/app-mode';

export function getAppMode(): AppMode {
  const cookieMode = parseAppMode(cookies().get(MODE_COOKIE)?.value);
  return cookieMode ?? defaultAppMode();
}
