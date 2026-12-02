'use client';

import { useEffect } from 'react';

export function ServiceWorkerRegister({ scope }: { scope: '/vendor/' | '/distributor/' }) {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const url = `${scope}sw.js`;
    navigator.serviceWorker.register(url, { scope }).catch(() => {
      // Registration failures must never block the app shell.
    });
  }, [scope]);

  return null;
}
