'use client';

import Link from 'next/link';
import { useState } from 'react';
import { AlertTriangle, MapPin, Package, Search } from 'lucide-react';
import { MobileHeader } from '@/components/mobile/MobileHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatKES } from '@/lib/format';
import type { DriverDeliveryStatus } from '@/lib/mock';
import { usePortalData } from '@/lib/data/DataProvider';
import { cn } from '@/lib/cn';

const FILTERS: { id: 'all' | DriverDeliveryStatus; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'exception', label: 'Exceptions' },
];

export default function DistributorOrdersPage() {
  const { driverDeliveries } = usePortalData().data;
  const [filter, setFilter] = useState<'all' | DriverDeliveryStatus>('all');
  const [query, setQuery] = useState('');

  const visible = driverDeliveries
    .filter((d) => filter === 'all' || d.status === filter)
    .filter((d) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        d.orderNumber.toLowerCase().includes(q) ||
        d.vendorName.toLowerCase().includes(q) ||
        d.location.toLowerCase().includes(q)
      );
    });

  return (
    <div>
      <MobileHeader title="Orders" subtitle="Assigned deliveries from your depot" />

      <div className="space-y-4 px-4 py-4">
        <p className="rounded-lg bg-primary-50 px-3 py-2 text-[11px] text-primary-800 ring-1 ring-inset ring-primary-200">
          Deliveries are assigned by the depot. Accepting or dispatching orders happens in the
          Depot workspace, not on the road.
        </p>

        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order, shop or area"
            aria-label="Search deliveries"
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none placeholder:text-slate-400 focus:border-primary-500"
          />
        </label>

        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                'min-h-[36px] shrink-0 rounded-full px-3 text-xs font-semibold ring-1 ring-inset',
                filter === f.id
                  ? 'bg-primary-600 text-white ring-primary-600'
                  : 'bg-white text-slate-600 ring-slate-300',
              )}
            >
              {f.label}
              <span className="ml-1 text-[10px] opacity-70">
                {f.id === 'all' ? driverDeliveries.length : driverDeliveries.filter((d) => d.status === f.id).length}
              </span>
            </button>
          ))}
        </div>

        <div className="space-y-2.5 md:grid md:grid-cols-2 md:gap-2.5 md:space-y-0">
          {visible.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
              <Package className="mx-auto h-6 w-6 text-slate-300" aria-hidden />
              <p className="mt-2 text-sm font-semibold text-slate-900">No deliveries match</p>
              <p className="text-xs text-slate-500">Clear the filter or search, or refresh when online.</p>
            </div>
          ) : (
            visible.map((delivery) => (
              <div key={delivery.id} className="rounded-lg border border-slate-300 bg-white p-3 shadow-card">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-semibold text-slate-500">{delivery.orderNumber}</p>
                    <p className="truncate text-sm font-semibold text-slate-900">{delivery.vendorName}</p>
                    <p className="flex items-center gap-1 truncate text-[11px] text-slate-500">
                      <MapPin className="h-3 w-3" aria-hidden /> {delivery.location}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <StatusBadge status={delivery.status} />
                    <p className="mt-1 text-[10px] text-slate-500">{delivery.window}</p>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <Package className="h-3.5 w-3.5 text-slate-400" aria-hidden />
                    {delivery.cylinders} cylinders · {formatKES(delivery.valueKes)}
                  </span>
                  <StatusBadge status={delivery.paymentStatus} />
                </div>

                {delivery.note ? (
                  <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900 ring-1 ring-inset ring-amber-200">
                    <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
                    {delivery.note}
                  </p>
                ) : null}

                <Link
                  href="/distributor/routes"
                  className="mt-2 inline-flex min-h-[40px] w-full items-center justify-center rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  View route & stop checklist
                </Link>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
