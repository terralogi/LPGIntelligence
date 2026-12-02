'use client';

import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function ConnectionStrip() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-[11px] font-medium text-amber-900"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden />
      Offline · showing last downloaded data. Changes stay on this device until synced.
    </div>
  );
}
