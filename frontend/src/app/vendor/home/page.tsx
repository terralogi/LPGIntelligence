'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  PackageOpen,
  PlusCircle,
  QrCode,
  RefreshCw,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { MobileHeader } from '@/components/mobile/MobileHeader';
import { InstallBanner } from '@/components/pwa/InstallBanner';
import { QuickAction } from '@/components/ui/QuickAction';
import { OrderCard } from '@/components/ui/OrderCard';
import { StockCard } from '@/components/ui/StockCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAppMode } from '@/components/mode/AppModeProvider';
import { formatKES } from '@/lib/format';
import { usePortalData } from '@/lib/data/DataProvider';

export default function VendorHomePage() {
  const { brandById, vendor, vendorOrders, vendorStock } = usePortalData().data;
  const { mode } = useAppMode();
  const lowStock = vendorStock.filter((s) => s.full <= 4);
  const incoming = vendorOrders.find((o) => o.status === 'in_transit');
  const recent = vendorOrders.slice(0, 3);
  const firstName = vendor.owner.split(' ')[0] || 'there';

  return (
    <div>
      <MobileHeader
        title={`Habari, ${firstName}`}
        subtitle={`${vendor.name} · ${vendor.location}`}
        right={
          <Link
            href="/vendor/profile"
            aria-label="Notifications"
            className="relative grid h-10 w-10 place-items-center rounded-lg text-slate-600 hover:bg-slate-100"
          >
            <Bell className="h-5 w-5" aria-hidden />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent-500" aria-hidden />
          </Link>
        }
      />

      <div className="space-y-6 px-4 py-4">
        <InstallBanner role="vendor" />

        <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
          <RefreshCw className="h-3 w-3" aria-hidden />
          {mode === 'live'
            ? 'Live data · refreshed for your shop'
            : 'Last refreshed today at 09:42 EAT · sample data'}
        </p>

        <section className="rounded-xl bg-primary-700 p-4 text-white shadow-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-primary-100">Outstanding balance</p>
              <p className="mt-0.5 text-3xl font-extrabold tabular-nums">{formatKES(vendor.balanceKes)}</p>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-white/15">
              <Wallet className="h-5 w-5" aria-hidden />
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] text-primary-100">
            <span>Credit limit {formatKES(vendor.creditLimitKes)}</span>
            {vendor.rating > 0 ? (
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <TrendingUp className="h-3 w-3" aria-hidden /> {vendor.rating} rating
              </span>
            ) : null}
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/20" aria-hidden>
            <div
              className="h-full rounded-full bg-accent-500"
              style={{ width: `${Math.round((vendor.balanceKes / vendor.creditLimitKes) * 100)}%` }}
            />
          </div>
          <Link
            href="/vendor/payments"
            className="mt-4 flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-white text-sm font-bold text-primary-700 hover:bg-primary-50"
          >
            Pay with M-Pesa
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </section>

        {incoming ? (
          <section className="rounded-xl border border-primary-200 bg-white p-4 shadow-card">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-primary-600">
                  Incoming delivery
                </p>
                <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900">
                  {incoming.orderNumber}
                </p>
                <p className="text-[11px] text-slate-500">
                  {incoming.items.reduce((s, i) => s + i.quantity, 0)} cylinders
                  {incoming.driverName ? ` · driver ${incoming.driverName}` : ''}
                  {incoming.vehicle ? ` · ${incoming.vehicle}` : ''}
                </p>
              </div>
              <StatusBadge status={incoming.status} />
            </div>
            <div className="mt-2 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
              <span>Expected arrival · 10:00–12:00 EAT</span>
              <Link href={`/vendor/orders/${incoming.id}`} className="font-semibold text-primary-700 hover:underline">
                Track
              </Link>
            </div>
          </section>
        ) : null}

        {lowStock.length > 0 ? (
          <section>
            <h2 className="mb-2 text-sm font-bold text-slate-900">Low stock</h2>
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white shadow-card">
              {lowStock.map((s) => {
                const brand = brandById(s.brandId);
                return (
                  <li key={`${s.brandId}-${s.size}`} className="flex items-center gap-2 px-3 py-2.5">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: brand?.color }} aria-hidden />
                    <p className="min-w-0 flex-1 truncate text-xs text-slate-700">
                      {brand?.name} · {s.size} · <span className="font-semibold">{s.full} full cylinders</span>
                    </p>
                    <Link
                      href="/vendor/new-order"
                      className="min-h-[36px] shrink-0 rounded-lg bg-accent-500 px-3 text-xs font-semibold text-slate-900 hover:bg-accent-400"
                    >
                      Reorder
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Your stock</h2>
            <Link href="/vendor/inventory" className="text-xs font-semibold text-primary-700 hover:underline">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {vendorStock.slice(0, 4).map((s) => (
              <StockCard key={`${s.brandId}-${s.size}`} {...s} />
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-bold text-slate-900">Quick actions</h2>
          <div className="grid grid-cols-4 gap-2">
            <QuickAction href="/vendor/new-order" icon={PlusCircle} label="New order" />
            <QuickAction href="/vendor/scanner" icon={QrCode} label="Scan cylinder" />
            <QuickAction href="/vendor/inventory" icon={PackageOpen} label="Request pickup" />
            <QuickAction href="/vendor/payments" icon={Wallet} label="Payments" />
          </div>
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Recent orders</h2>
            <Link href="/vendor/orders" className="text-xs font-semibold text-primary-700 hover:underline">
              View all
            </Link>
          </div>
          <div className="space-y-2.5 md:grid md:grid-cols-2 md:gap-2.5 md:space-y-0">
            {recent.map((order) => (
              <OrderCard key={order.id} order={order} href={`/vendor/orders/${order.id}`} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
