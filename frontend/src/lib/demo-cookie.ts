'use client';

import { DEMO_USER_COOKIE } from '@/lib/workspaces';

export function setDemoUser(id: string) {
  document.cookie = `${DEMO_USER_COOKIE}=${encodeURIComponent(id)}; path=/; max-age=604800; samesite=lax`;
}

export function clearDemoUser() {
  document.cookie = `${DEMO_USER_COOKIE}=; path=/; max-age=0; samesite=lax`;
}
