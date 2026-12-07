import Link from 'next/link';
import type { ReactNode } from 'react';
import { ChevronLeft, Flame } from 'lucide-react';
import { ModeBadge } from '@/components/mode/ModeBadge';

export function MobileHeader({
  title,
  subtitle,
  backHref,
  right,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
  right?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-300 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="flex min-h-[60px] items-center gap-2 px-4">
        {backHref ? (
          <Link
            href={backHref}
            aria-label="Go back"
            className="-ml-1 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-slate-100"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </Link>
        ) : (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary-600 text-white">
            <Flame className="h-5 w-5" aria-hidden />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-1.5 truncate text-lg font-bold text-slate-800">
            {title}
            <ModeBadge />
          </h1>
          {subtitle ? (
            <p className="truncate text-xs text-slate-500">{subtitle}</p>
          ) : null}
        </div>
        {right ? <div className="shrink-0">{right}</div> : null}
      </div>
    </header>
  );
}
