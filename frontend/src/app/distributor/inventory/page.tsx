'use client';

import { useState } from 'react';
import {
  ArrowLeftRight,
  ScanLine,
  Truck,
  Warehouse,
} from 'lucide-react';
import { MobileHeader } from '@/components/mobile/MobileHeader';
import { formatNumber } from '@/lib/format';
import type { StockRow } from '@/lib/mock';
import { usePortalData } from '@/lib/data/DataProvider';
import { cn } from '@/lib/cn';

type Tab = 'truck' | 'depot';

export default function DistributorInventoryPage() {
  const { brandById, depotStock: seedDepot, truckStock: seedTruck } = usePortalData().data;
  const [tab, setTab] = useState<Tab>('truck');
  const [truck, setTruck] = useState<StockRow[]>(seedTruck);
  const [depot, setDepot] = useState<StockRow[]>(seedDepot);
  const [brandId, setBrandId] = useState(seedTruck[0].brandId);
  const [size, setSize] = useState(seedTruck[0].size);
  const [qty, setQty] = useState(1);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const rows = tab === 'truck' ? truck : depot;
  const setRows = tab === 'truck' ? setTruck : setDepot;
  const totalFull = rows.reduce((s, r) => s + r.full, 0);
  const totalEmpty = rows.reduce((s, r) => s + r.empty, 0);
  const totalQuarantined = rows.reduce((s, r) => s + r.quarantined, 0);
  const sizes = rows.filter((r) => r.brandId === brandId).map((r) => r.size);

  function transfer(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const from = tab === 'truck' ? truck : depot;
    const to = tab === 'truck' ? depot : truck;
    const fromRow = from.find((r) => r.brandId === brandId && r.size === size);
    if (!fromRow) return setError('Pick a stock line to transfer.');
    if (qty < 1) return setError('Quantity must be at least 1.');
    if (qty > fromRow.full) return setError(`Only ${fromRow.full} full cylinder(s) available.`);

    const nextFrom = from.map((r) =>
      r.brandId === brandId && r.size === size ? { ...r, full: r.full - qty } : r,
    );
    const existing = to.find((r) => r.brandId === brandId && r.size === size);
    const nextTo = existing
      ? to.map((r) => (r.brandId === brandId && r.size === size ? { ...r, full: r.full + qty } : r))
      : [...to, { brandId, size, full: qty, empty: 0, quarantined: 0 }];

    if (tab === 'truck') {
      setTruck(nextFrom);
      setDepot(nextTo);
    } else {
      setDepot(nextFrom);
      setTruck(nextTo);
    }
    setNotice(
      `Transferred ${qty}× ${brandById(brandId)?.code} ${size} ${tab === 'truck' ? 'to depot' : 'to truck'}.`,
    );
    setQty(1);
  }

  return (
    <div>
      <MobileHeader title="Inventory" subtitle="Truck and depot stock" />

      <div className="space-y-4 px-4 py-4">
        <div role="tablist" aria-label="Stock location" className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
          {([
            { id: 'truck', label: 'Truck stock', icon: Truck },
            { id: 'depot', label: 'Depot stock', icon: Warehouse },
          ] as const).map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                const target = t.id === 'truck' ? truck : depot;
                if (target[0]) {
                  setBrandId(target[0].brandId);
                  setSize(target[0].size);
                }
                setNotice(null);
                setError(null);
              }}
              className={cn(
                'inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-md text-xs font-semibold',
                tab === t.id ? 'bg-white text-primary-700 shadow-card' : 'text-slate-500',
              )}
            >
              <t.icon className="h-3.5 w-3.5" aria-hidden />
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-lg border border-slate-300 border-l-4 border-l-success bg-white p-3 shadow-card">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Full</p>
            <p className="text-2xl font-bold tabular-nums text-slate-800">{formatNumber(totalFull)}</p>
          </div>
          <div className="rounded-lg border border-slate-300 border-l-4 border-l-slate-400 bg-white p-3 shadow-card">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Empty</p>
            <p className="text-2xl font-bold tabular-nums text-slate-800">{formatNumber(totalEmpty)}</p>
          </div>
          <div className="rounded-lg border border-slate-300 border-l-4 border-l-error bg-white p-3 shadow-card">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Quar.</p>
            <p className="text-2xl font-bold tabular-nums text-rose-700">{formatNumber(totalQuarantined)}</p>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            {tab === 'truck' ? 'On this truck' : 'At the depot'}
          </h2>
          <button
            type="button"
            onClick={() => setNotice('Scanner ready — point at a cylinder QR label.')}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-primary-600 px-3 text-xs font-semibold text-white hover:bg-primary-700"
          >
            <ScanLine className="h-3.5 w-3.5" aria-hidden /> Scan to update
          </button>
        </div>

        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-card">
          <ul className="divide-y divide-slate-50">
            {rows.map((r) => {
              const brand = brandById(r.brandId);
              return (
                <li key={`${r.brandId}-${r.size}`} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: brand?.color }} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-900">{brand?.name}</p>
                    <p className="text-[11px] text-slate-500">{r.size}</p>
                  </div>
                  <div className="flex items-center gap-3 text-right">
                    <div>
                      <p className="text-sm font-bold tabular-nums text-emerald-700">{r.full}</p>
                      <p className="text-[9px] uppercase text-slate-400">full</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold tabular-nums text-slate-600">{r.empty}</p>
                      <p className="text-[9px] uppercase text-slate-400">empty</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold tabular-nums text-rose-700">{r.quarantined}</p>
                      <p className="text-[9px] uppercase text-slate-400">quar.</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-card">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <ArrowLeftRight className="h-4 w-4 text-primary-600" aria-hidden />
            Transfer to {tab === 'truck' ? 'depot' : 'truck'}
          </h2>
          <form onSubmit={transfer} className="mt-3 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="tbrand" className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Brand
                </label>
                <select
                  id="tbrand"
                  value={brandId}
                  onChange={(e) => {
                    setBrandId(e.target.value);
                    const first = rows.find((r) => r.brandId === e.target.value);
                    if (first) setSize(first.size);
                  }}
                  className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-2 text-xs"
                >
                  {Array.from(new Set(rows.map((r) => r.brandId))).map((id) => (
                    <option key={id} value={id}>{brandById(id)?.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="tsize" className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Size
                </label>
                <select
                  id="tsize"
                  value={size}
                  onChange={(e) => setSize(e.target.value as StockRow['size'])}
                  className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-2 text-xs"
                >
                  {sizes.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label htmlFor="tqty" className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Quantity
                </label>
                <input
                  id="tqty"
                  type="number"
                  min={1}
                  value={qty}
                  onChange={(e) => setQty(Number(e.target.value))}
                  className="min-h-[40px] w-full rounded-lg border border-slate-200 px-3 text-sm tabular-nums outline-none focus:border-primary-500"
                />
              </div>
              <button
                type="submit"
                className="min-h-[40px] rounded-lg bg-primary-600 px-4 text-xs font-semibold text-white hover:bg-primary-700"
              >
                Transfer
              </button>
            </div>
            {error ? (
              <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-inset ring-rose-200">
                {error}
              </p>
            ) : null}
            {notice ? (
              <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800 ring-1 ring-inset ring-emerald-200">
                {notice}
              </p>
            ) : null}
          </form>
        </section>
      </div>
    </div>
  );
}
