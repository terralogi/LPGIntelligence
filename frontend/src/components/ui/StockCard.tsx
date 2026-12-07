'use client';

import { Flame } from 'lucide-react';
import type { Brand, CylinderSize } from '@/lib/mock';
import { usePortalData } from '@/lib/data/DataProvider';
import { cn } from '@/lib/cn';

export function StockCard({
  brandId,
  size,
  full,
  empty,
  quarantined = 0,
}: {
  brandId: string;
  size: CylinderSize;
  full: number;
  empty: number;
  quarantined?: number;
}) {
  const { brandById } = usePortalData().data;
  const brand: Brand | undefined = brandById(brandId);
  const low = full <= 4;
  return (
    <div className="rounded-lg border border-slate-300 bg-white p-3 shadow-card">
      <div className="flex items-center gap-2">
        <span
          className="grid h-7 w-7 place-items-center rounded-lg text-white"
          style={{ backgroundColor: brand?.color ?? '#1B4578' }}
        >
          <Flame className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-slate-800">
            {brand?.name ?? 'Brand'}
          </p>
          <p className="text-[11px] text-slate-500">{size} cylinders</p>
        </div>
        {low ? (
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
            Low
          </span>
        ) : null}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        <div className="rounded-lg bg-emerald-50 px-1.5 py-1.5">
          <p className="text-[9px] font-medium uppercase tracking-wide text-emerald-700">Full</p>
          <p className={cn('text-base font-bold tabular-nums', low ? 'text-amber-700' : 'text-emerald-800')}>
            {full}
          </p>
        </div>
        <div className="rounded-lg bg-slate-50 px-1.5 py-1.5">
          <p className="text-[9px] font-medium uppercase tracking-wide text-slate-500">Empty</p>
          <p className="text-base font-bold tabular-nums text-slate-700">{empty}</p>
        </div>
        <div className="rounded-lg bg-rose-50 px-1.5 py-1.5">
          <p className="text-[9px] font-medium uppercase tracking-wide text-rose-600">Quar.</p>
          <p className="text-base font-bold tabular-nums text-rose-700">{quarantined}</p>
        </div>
      </div>
    </div>
  );
}
