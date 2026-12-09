'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { MobileHeader } from '@/components/mobile/MobileHeader';
import { OrderCard } from '@/components/ui/OrderCard';
import { EmptyState } from '@/components/ui/States';
import { usePortalData } from '@/lib/data/DataProvider';
import { cn } from '@/lib/cn';

const TABS = ['Active', 'Completed', 'Drafts'] as const;
type Tab = (typeof TABS)[number];

function matchesTab(status: string, tab: Tab) {
  if (tab === 'Active') return ['pending', 'confirmed', 'assigned', 'in_transit'].includes(status);
  if (tab === 'Completed') return ['delivered', 'cancelled'].includes(status);
  return status === 'draft';
}

export default function VendorOrdersPage() {
  const { brands, vendorOrders } = usePortalData().data;
  const [tab, setTab] = useState<Tab>('Active');
  const [brandFilter, setBrandFilter] = useState('all');
  const [query, setQuery] = useState('');

  const visible = vendorOrders
    .filter((o) => matchesTab(o.status, tab))
    .filter((o) => brandFilter === 'all' || o.items.some((i) => i.brandId === brandFilter))
    .filter((o) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.vendorName.toLowerCase().includes(q) ||
        o.items.some((i) => (brands.find((b) => b.id === i.brandId)?.name ?? '').toLowerCase().includes(q))
      );
    });

  return (
    <div>
      <MobileHeader
        title="Orders"
        subtitle="Search, track and reorder"
        right={
          <Link
            href="/vendor/new-order"
            aria-label="New order"
            className="grid h-10 w-10 place-items-center rounded-lg bg-accent-500 text-slate-900 hover:bg-accent-400"
          >
            <Plus className="h-5 w-5" aria-hidden />
          </Link>
        }
      />

      <div className="px-4 py-3">
        <div role="tablist" aria-label="Order status" className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
          {TABS.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                'min-h-[40px] rounded-md text-xs font-semibold transition-colors',
                tab === t ? 'bg-white text-primary-700 shadow-card' : 'text-slate-500 hover:text-slate-800',
              )}
            >
              {t}
              <span className="ml-1 text-[10px] text-slate-400">
                {vendorOrders.filter((o) => matchesTab(o.status, t)).length}
              </span>
            </button>
          ))}
        </div>

        <label className="relative mt-3 block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order number or brand"
            aria-label="Search orders"
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none placeholder:text-slate-400 focus:border-primary-500"
          />
        </label>

        <div className="no-scrollbar -mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 pb-1">
          <FilterPill active={brandFilter === 'all'} onClick={() => setBrandFilter('all')}>
            All brands
          </FilterPill>
          {brands.map((b) => (
            <FilterPill
              key={b.id}
              active={brandFilter === b.id}
              onClick={() => setBrandFilter(b.id)}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: b.color }} aria-hidden />
              {b.code}
            </FilterPill>
          ))}
        </div>

        <div className="mt-3 space-y-2.5 md:grid md:grid-cols-2 md:gap-2.5 md:space-y-0">
          {visible.length === 0 ? (
            <EmptyState
              title={`No ${tab.toLowerCase()} orders`}
              hint={
                tab === 'Drafts'
                  ? 'Drafts are saved on this device and need online review before submission.'
                  : 'New orders you place will appear here with their current status.'
              }
            />
          ) : (
            visible.map((order) => (
              <OrderCard key={order.id} order={order} href={`/vendor/orders/${order.id}`} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium ring-1 ring-inset',
        active
          ? 'bg-primary-600 text-white ring-primary-600'
          : 'bg-white text-slate-600 ring-slate-300',
      )}
    >
      {children}
    </button>
  );
}
