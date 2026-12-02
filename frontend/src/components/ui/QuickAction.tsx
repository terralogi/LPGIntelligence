import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';

export function QuickAction({
  href,
  icon: Icon,
  label,
  hint,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  hint?: string;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-[88px] flex-col items-start justify-between gap-2 rounded-lg border border-slate-300 bg-white p-3 shadow-card transition-colors hover:border-primary-300 hover:bg-primary-50/40"
    >
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary-50 text-primary-700">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <span className="block">
        <span className="block text-xs font-semibold text-slate-900">{label}</span>
        {hint ? <span className="block text-[11px] text-slate-500">{hint}</span> : null}
      </span>
    </Link>
  );
}
