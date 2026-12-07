'use client';

import { useEffect, useRef } from 'react';
import { Loader2, RotateCcw, ShieldAlert, X } from 'lucide-react';
import { useAppMode } from '@/components/mode/AppModeProvider';

export function ResetDemoDialog() {
  const { resetOpen, resetting, cancelResetDemo, confirmResetDemo } = useAppMode();
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!resetOpen) return;
    confirmRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') cancelResetDemo();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resetOpen, cancelResetDemo]);

  if (!resetOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/50 p-4 sm:items-center">
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="Close reset demo dialog"
        onClick={cancelResetDemo}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-demo-title"
        aria-describedby="reset-demo-description"
        className="relative w-full max-w-md rounded-2xl border border-amber-300 bg-white p-5 shadow-float sm:p-6"
      >
        <button
          type="button"
          onClick={cancelResetDemo}
          disabled={resetting}
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50"
          aria-label="Close"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>

        <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-300">
          <ShieldAlert className="h-5 w-5" aria-hidden />
        </span>
        <h2 id="reset-demo-title" className="mt-3 text-lg font-extrabold text-slate-900">
          Reset sample data?
        </h2>
        <p id="reset-demo-description" className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Demo edits, simulated actions and demo drafts stored in this browser will be
          removed and the canonical demo records restored. Live data and live accounts are
          never touched.
        </p>

        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={cancelResetDemo}
            disabled={resetting}
            className="min-h-[44px] flex-1 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={() => void confirmResetDemo()}
            disabled={resetting}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-amber-700 px-3 text-sm font-bold text-white hover:bg-amber-800 disabled:opacity-60"
          >
            {resetting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <RotateCcw className="h-4 w-4" aria-hidden />
            )}
            {resetting ? 'Resetting…' : 'Reset demo'}
          </button>
        </div>
      </div>
    </div>
  );
}
