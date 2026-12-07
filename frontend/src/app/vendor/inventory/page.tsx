'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, Boxes, PackageCheck, PackageOpen } from 'lucide-react';
import { MobileHeader } from '@/components/mobile/MobileHeader';
import { StatCard } from '@/components/ui/Card';
import { formatNumber } from '@/lib/format';
import { usePortalData } from '@/lib/data/DataProvider';
import { cn } from '@/lib/cn';

export default function VendorInventoryPage() {
  const { brandById, brands, CYLINDER_SIZES, vendorStock } = usePortalData().data;
  const [brandFilter, setBrandFilter] = useState('all');
  const [sizeFilter, setSizeFilter] = useState('all');

  const rows = useMemo(
    () =>
      vendorStock.filter(
        (s) =>
          (brandFilter === 'all' || s.brandId === brandFilter) &&
          (sizeFilter === 'all' || s.size === sizeFilter),
      ),
    [brandFilter, sizeFilter],
  );

  const totalFull = vendorStock.reduce((s, r) => s + r.full, 0);
  const totalEmpty = vendorStock.reduce((s, r) => s + r.empty, 0);
  const totalQuarantined = vendorStock.reduce((s, r) => s + r.quarantined, 0);
  const low = vendorStock.filter((r) => r.full <= 4);

  return (
    <div>
      <MobileHeader title="Inventory" subtitle="Full, empty and quarantined stock" backHref="/vendor/home" />

      <div className="space-y-6 px-4 py-4">
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <StatCard label="Full" value={formatNumber(totalFull)} tone="good" icon={<PackageCheck className="h-4 w-4 text-emerald-600" aria-hidden />} />
          <StatCard label="Empty" value={formatNumber(totalEmpty)} tone="default" icon={<PackageOpen className="h-4 w-4 text-slate-400" aria-hidden />} />
          <StatCard label="Quarantined" value={formatNumber(totalQuarantined)} tone="bad" icon={<AlertTriangle className="h-4 w-4 text-rose-500" aria-hidden />} />
          <StatCard label="Low-stock lines" value={formatNumber(low.length)} tone={low.length ? 'warn' : 'good'} icon={<AlertTriangle className="h-4 w-4 text-amber-500" aria-hidden />} />
        </div>

        {low.length > 0 ? (
          <div className="rounded-lg bg-amber-50 p-3 text-amber-900 ring-1 ring-inset ring-amber-200">
            <p className="flex items-center gap-2 text-xs font-semibold">
              <AlertTriangle className="h-4 w-4" aria-hidden />
              Reorder soon
            </p>
            <p className="mt-1 text-xs">
              {low.map((r) => `${brandById(r.brandId)?.code} ${r.size} (${r.full} left)`).join(' · ')}
            </p>
          </div>
        ) : null}

        <section className="rounded-lg border border-slate-200 bg-white shadow-card">
          <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2.5">
            <Boxes className="h-4 w-4 text-primary-600" aria-hidden />
            <h2 className="text-sm font-bold text-slate-900">Stock table</h2>
          </div>
          <div className="grid grid-cols-2 gap-2 px-3 py-2.5">
            <div>
              <label htmlFor="brand" className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Brand
              </label>
              <select
                id="brand"
                value={brandFilter}
                onChange={(e) => setBrandFilter(e.target.value)}
                className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-2 text-xs"
              >
                <option value="all">All brands</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="size" className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Size
              </label>
              <select
                id="size"
                value={sizeFilter}
                onChange={(e) => setSizeFilter(e.target.value)}
                className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-2 text-xs"
              >
                <option value="all">All sizes</option>
                {CYLINDER_SIZES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[320px] text-left text-sm">
              <thead>
                <tr className="border-y border-slate-100 bg-slate-50/60">
                  <th scope="col" className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Brand</th>
                  <th scope="col" className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Size</th>
                  <th scope="col" className="px-3 py-2 text-right text-[10px] font-semibold uppercase tracking-wide text-slate-500">Full</th>
                  <th scope="col" className="px-3 py-2 text-right text-[10px] font-semibold uppercase tracking-wide text-slate-500">Empty</th>
                  <th scope="col" className="px-3 py-2 text-right text-[10px] font-semibold uppercase tracking-wide text-slate-500">Quar.</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const brand = brandById(r.brandId);
                  return (
                    <tr key={`${r.brandId}-${r.size}`} className="border-b border-slate-50 last:border-0">
                      <td className="px-3 py-2.5">
                        <span className="flex items-center gap-2">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: brand?.color }} aria-hidden />
                          <span className="text-xs font-medium text-slate-800">{brand?.name}</span>
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-600">{r.size}</td>
                      <td className={cn('px-3 py-2.5 text-right text-sm font-bold tabular-nums', r.full <= 4 ? 'text-amber-700' : 'text-emerald-700')}>
                        {r.full}
                      </td>
                      <td className="px-3 py-2.5 text-right text-sm font-semibold tabular-nums text-slate-600">
                        {r.empty}
                      </td>
                      <td className="px-3 py-2.5 text-right text-sm font-semibold tabular-nums text-rose-700">
                        {r.quarantined}
                      </td>
                    </tr>
                  );
                })}
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-xs text-slate-500">
                      No stock matches these filters.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
