'use client';

import { useAppMode } from '@/components/mode/AppModeProvider';

export function ModeBadge({ className = '' }: { className?: string }) {
  const { isDemo } = useAppMode();

  if (isDemo) {
    return (
      <span
        className={`inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900 ring-1 ring-inset ring-amber-300 ${className}`}
      >
        Demo
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800 ring-1 ring-inset ring-emerald-200 ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden />
      Live
    </span>
  );
}
