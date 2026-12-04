'use client';

import { useEffect } from 'react';

export function ServiceWorkerRegister({ scope }: { scope: '/vendor/' | '/distributor/' }) {
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const file = process.env.NODE_ENV === 'production' ? 'sw.js' : 'sw-dev.js';
    const url = `${scope}${file}`;
    navigator.serviceWorker.register(url, { scope }).catch(() => {
      // Registration failures must never block the app shell.
    });
  }, [scope]);

  return null;
}
