'use client';

import { useEffect } from 'react';
import { useAppMode } from '@/components/mode/AppModeProvider';

export function ServiceWorkerRegister({ scope }: { scope: '/vendor/' | '/distributor/' }) {
  const { mode } = useAppMode();

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const file = process.env.NODE_ENV === 'production' ? 'sw.js' : 'sw-dev.js';
    // Cache/worker identity includes the mode so demo and live never share a
    // service worker cache namespace.
    const url = `${scope}${file}?mode=${mode}`;
    navigator.serviceWorker.register(url, { scope }).catch(() => {
      // Registration failures must never block the app shell.
    });
  }, [scope, mode]);

  return null;
}
