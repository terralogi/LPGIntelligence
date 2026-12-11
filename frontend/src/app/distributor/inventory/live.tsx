'use client';

import { useMemo } from 'react';
import { useQuery } from '@apollo/client';
import { Boxes } from 'lucide-react';

import { MobileHeader } from '@/components/mobile/MobileHeader';
import {
  DRIVER_INVENTORY_QUERY,
  transferSize,
  type DriverInventoryData,
} from '@/lib/data/driver-live';

type StockRow = {
  brandId: string;
  brandName: string;
  size: string;
  full: number;
  empty: number;
};

export function DriverInventoryLive() {
  const { data, loading } = useQuery<DriverInventoryData>(DRIVER_INVENTORY_QUERY, {
    fetchPolicy: 'cache-and-network',
    errorPolicy: 'all',
  });
  const driver = data?.myDriver;

  const rows = useMemo<StockRow[]>(() => {
    const grouped = new Map<string, StockRow>();
    for (const row of driver?.distributor.inventory ?? []) {
      const size = transferSize(row.cylinderSize);
      if (!size) continue;
      const brandId = String(row.brand?.id ?? '');
      const key = `${brandId}|${size}`;
      const current =
        grouped.get(key) ?? {
          brandId,
          brandName: row.brand?.name ?? 'Brand',
          size,
          full: 0,
          empty: 0,
        };
      if (row.cylinderStatus.toUpperCase() === 'FULL') current.full += row.count;
      else current.empty += row.count;
      grouped.set(key, current);
    }
    return Array.from(grouped.values()).sort(
      (a, b) =>
        a.brandName.localeCompare(b.brandName) || a.size.localeCompare(b.size),
    );
  }, [driver]);

  const totalFull = rows.reduce((sum, row) => sum + row.full, 0);
  const totalEmpty = rows.reduce((sum, row) => sum + row.empty, 0);

  return (
    <div>
      <MobileHeader
        title="Depot stock"
        subtitle={
          driver
            ? `${driver.distributor.businessName} · full and empty cylinders`
            : 'Depot inventory'
        }
      />

      <div className="space-y-4 px-4 py-4">
        <section className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
              Full cylinders
            </p>
            <p className="mt-0.5 text-2xl font-extrabold tabular-nums text-emerald-900">
              {totalFull}
            </p>
          </div>
          <div className="rounded-xl border border-slate-300 bg-white p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Empty cylinders
            </p>
            <p className="mt-0.5 text-2xl font-extrabold tabular-nums text-slate-900">
              {totalEmpty}
            </p>
          </div>
        </section>

        <div className="rounded-lg border border-slate-300 bg-white shadow-card">
          <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2.5">
            <Boxes className="h-4 w-4 text-primary-600" aria-hidden />
            <h2 className="text-sm font-bold text-slate-900">By brand and size</h2>
          </div>

          {loading && !driver ? (
            <p className="px-3 py-4 text-sm text-slate-500">Loading depot stock…</p>
          ) : rows.length === 0 ? (
            <p className="px-3 py-4 text-sm text-slate-500">
              No depot stock recorded yet. Movements recorded by the depot or
              drivers will update these balances.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {rows.map((row) => (
                <li
                  key={`${row.brandId}-${row.size}`}
                  className="flex items-center justify-between gap-3 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {row.brandName}
                    </p>
                    <p className="text-[11px] text-slate-500">{row.size}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-4 text-right">
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-slate-400">
                        Full
                      </p>
                      <p className="text-sm font-bold tabular-nums text-emerald-700">
                        {row.full}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-slate-400">
                        Empty
                      </p>
                      <p className="text-sm font-bold tabular-nums text-slate-700">
                        {row.empty}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
