'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { RotateCcw, ShieldAlert, LogIn } from 'lucide-react';
import { useAppMode } from '@/components/mode/AppModeProvider';

export function DemoModeBanner() {
  const { isDemo, resetting, resetDemo, exitDemo } = useAppMode();
  const pathname = usePathname();

  useEffect(() => {
    if (!isDemo) return;
    if (!document.title.startsWith('Demo · ')) {
      document.title = `Demo · ${document.title}`;
    }
  }, [isDemo, pathname]);

  if (!isDemo) return null;

  return (
    <div
      role="status"
      className="border-b border-amber-300 bg-amber-100 text-amber-950"
    >
      <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2 sm:px-6">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold sm:text-sm">
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden />
          Demo mode — Actions use sample data only
        </span>
        <span className="hidden text-[11px] font-medium text-amber-800 md:inline">
          Fictional Kenyan LPG records · no real users or payments
        </span>
        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void resetDemo()}
            disabled={resetting}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-amber-400 bg-white/70 px-2.5 text-[11px] font-bold text-amber-900 hover:bg-white disabled:opacity-60"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            {resetting ? 'Resetting…' : 'Reset demo'}
          </button>
          <button
            type="button"
            onClick={() => void exitDemo()}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md bg-amber-900 px-2.5 text-[11px] font-bold text-white hover:bg-amber-950"
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden />
            Live sign-in
          </button>
        </div>
      </div>
    </div>
  );
}
