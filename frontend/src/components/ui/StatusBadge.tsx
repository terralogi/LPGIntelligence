import { cn } from '@/lib/cn';

// Colour + text label, never colour alone (low-literacy friendly).
const STYLES: Record<string, string> = {
  // orders
  pending: 'bg-amber-50 text-amber-800 ring-amber-200',
  confirmed: 'bg-primary-50 text-primary-700 ring-primary-200',
  assigned: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  in_transit: 'bg-sky-50 text-sky-700 ring-sky-200',
  delivered: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  accepted: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
  // payments
  unpaid: 'bg-rose-50 text-rose-700 ring-rose-200',
  partial: 'bg-amber-50 text-amber-800 ring-amber-200',
  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  awaiting_verification: 'bg-amber-50 text-amber-800 ring-amber-200',
  verified_paid: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  // transfers / routes
  draft: 'bg-slate-100 text-slate-600 ring-slate-200',
  optimised: 'bg-primary-50 text-primary-700 ring-primary-200',
  dispatched: 'bg-sky-50 text-sky-700 ring-sky-200',
  in_progress: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  exception: 'bg-rose-50 text-rose-700 ring-rose-200',
  // cylinders
  full: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  empty: 'bg-slate-100 text-slate-700 ring-slate-200',
  refilling: 'bg-sky-50 text-sky-700 ring-sky-200',
  condemned: 'bg-rose-50 text-rose-700 ring-rose-200',
  lost: 'bg-rose-50 text-rose-700 ring-rose-200',
  // generic
  active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  inactive: 'bg-slate-100 text-slate-600 ring-slate-200',
  suspended: 'bg-rose-50 text-rose-700 ring-rose-200',
  verified: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  invited: 'bg-sky-50 text-sky-700 ring-sky-200',
  under_review: 'bg-amber-50 text-amber-800 ring-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  // severity / operations
  high: 'bg-rose-50 text-rose-700 ring-rose-200',
  medium: 'bg-amber-50 text-amber-800 ring-amber-200',
  low: 'bg-slate-100 text-slate-600 ring-slate-200',
  open: 'bg-rose-50 text-rose-700 ring-rose-200',
  investigating: 'bg-amber-50 text-amber-800 ring-amber-200',
  resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  pass: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  fail: 'bg-rose-50 text-rose-700 ring-rose-200',
  operational: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  degraded: 'bg-amber-50 text-amber-800 ring-amber-200',
  // notification severity
  warning: 'bg-amber-50 text-amber-800 ring-amber-200',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  primary: 'bg-primary-50 text-primary-700 ring-primary-200',
  error: 'bg-rose-50 text-rose-700 ring-rose-200',
};

export function StatusBadge({
  status,
  className,
}: {
  status: string | null | undefined;
  className?: string;
}) {
  const key = (status ?? 'unknown').toLowerCase().replace(/\s+/g, '_');
  const style = STYLES[key] ?? 'bg-slate-100 text-slate-600 ring-slate-200';
  const label = (status ?? 'unknown').replace(/_/g, ' ');
  return (
    <span
      className={cn(
        'inline-flex min-h-[24px] items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset',
        style,
        className,
      )}
    >
      <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden />
      {label}
    </span>
  );
}
