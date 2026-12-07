'use client';

import { useState } from 'react';
import {
  ClipboardList,
  CreditCard,
  GripVertical,
  MapPin,
  Store,
  Truck,
  Wallet,
} from 'lucide-react';
import { Card, CardHeader, StatCard } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PageHeading } from '@/components/dashboard/DashboardShell';
import { DonutChart } from '@/components/ui/charts';
import { DataTable } from '@/components/ui/DataTable';
import { formatKES, formatNumber } from '@/lib/format';
import type { Order } from '@/lib/mock';
import type { DemoDataset } from '@/lib/data/provider-types';
import { usePortalData } from '@/lib/data/DataProvider';
import { cn } from '@/lib/cn';

const TABS = ['Orders', 'Dispatch & fleet', 'Depot inventory', 'Vendors', 'Payments'] as const;
type Tab = (typeof TABS)[number];

type Column = DemoDataset['kanbanColumns'][number];

function paymentMix(summary: DemoDataset['paymentsSummary']) {
  return [
    { name: 'M-Pesa', value: summary.mpesaShare, color: '#34A853' },
    { name: 'Cash', value: summary.cashShare, color: '#F7941D' },
  ];
}

export default function DistributorManagerPage() {
  const {
    depotStock,
    distributorManagerKpis,
    fleet,
    fleetSummary,
    kanbanColumns,
    paymentsSummary,
    vendorDirectory,
  } = usePortalData().data;
  const PAYMENT_MIX = paymentMix(paymentsSummary);
  const [tab, setTab] = useState<Tab>('Orders');
  const [columns, setColumns] = useState<Column[]>(kanbanColumns);

  function moveOrder(orderId: string, fromId: string, toId: string) {
    if (fromId === toId) return;
    setColumns((prev) => {
      const from = prev.find((c) => c.id === fromId);
      const order = from?.orders.find((o) => o.id === orderId);
      if (!order) return prev;
      return prev.map((c) => {
        if (c.id === fromId) return { ...c, orders: c.orders.filter((o) => o.id !== orderId) };
        if (c.id === toId) return { ...c, orders: [...c.orders, order] };
        return c;
      });
    });
  }

  return (
    <div className="space-y-5">
      <PageHeading
        title="Distributor Manager"
        subtitle="Depot operations for Nairobi Central Depot. Prototype data — not live dispatch."
        action={<StatusBadge status="preview" />}
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Active vehicles" value={formatNumber(distributorManagerKpis.activeVehicles)} hint={`${fleetSummary.onRoute} on route`} icon={<Truck className="h-4 w-4 text-primary-500" aria-hidden />} />
        <StatCard label="Pending orders" value={formatNumber(distributorManagerKpis.pendingOrders)} hint="Awaiting confirmation" tone="warn" icon={<ClipboardList className="h-4 w-4 text-amber-500" aria-hidden />} />
        <StatCard label="Total vendors" value={formatNumber(distributorManagerKpis.totalVendors)} hint="+12 this week" tone="good" icon={<Store className="h-4 w-4 text-emerald-500" aria-hidden />} />
        <StatCard label="Today's revenue" value={formatKES(distributorManagerKpis.todayRevenueKes)} hint="M-Pesa + cash" tone="accent" icon={<Wallet className="h-4 w-4 text-accent-500" aria-hidden />} />
      </div>

      <Card>
        <CardHeader
          title="Fleet overview"
          subtitle={`${fleet.length} vehicles · sample locations, not live GPS`}
          icon={<MapPin className="h-4 w-4" aria-hidden />}
          action={
            <div className="hidden items-center gap-3 text-[11px] text-slate-500 sm:flex">
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-success" aria-hidden /> On route</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-warning" aria-hidden /> Loading</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-slate-400" aria-hidden /> Idle</span>
            </div>
          }
        />
        <div className="map-grid relative m-3 h-64 overflow-hidden rounded-lg border border-slate-200 sm:m-4">
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full opacity-25" aria-hidden preserveAspectRatio="none">
            <path d="M30 5 L55 10 L70 24 L78 44 L70 66 L60 86 L42 96 L28 78 L20 54 L12 34 Z" fill="#b3c9e3" stroke="#1B4578" strokeWidth="0.6" />
          </svg>
          {fleet.map((v) => {
            const tone =
              v.status === 'On route' ? 'bg-success' : v.status === 'Loading' ? 'bg-warning' : 'bg-slate-400';
            return (
              <button
                key={v.id}
                type="button"
                title={`${v.driver} · ${v.vehicle} · ${v.status}`}
                className="group absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${v.x}%`, top: `${v.y}%` }}
              >
                <span className={`grid h-7 w-7 place-items-center rounded-full ${tone} text-white ring-4 ring-white shadow-card transition-transform group-hover:scale-110`}>
                  <Truck className="h-3.5 w-3.5" aria-hidden />
                </span>
                <span className="absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-md bg-white/95 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 shadow-card">
                  {v.driver.split(' ')[0]} · {v.zone}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      <div role="tablist" aria-label="Distributor sections" className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              'min-h-[40px] shrink-0 rounded-full px-4 text-sm font-medium ring-1 ring-inset',
              tab === t ? 'bg-primary-600 text-white ring-primary-600' : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50',
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Dispatch & fleet' ? (
        <Card>
          <CardHeader title="Fleet" subtitle="Load, status and deliveries" />
          <DataTable
            caption="Fleet management"
            keyOf={(r: DemoDataset['fleet'][number]) => r.id}
            rows={fleet}
            columns={[
              { key: 'driver', header: 'Driver', render: (r) => (
                <div>
                  <p className="text-sm font-semibold text-slate-900">{r.driver}</p>
                  <p className="font-mono text-[11px] text-slate-500">{r.vehicle}</p>
                </div>
              ) },
              { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status === 'On route' ? 'in_transit' : r.status === 'Loading' ? 'pending' : 'inactive'} /> },
              { key: 'load', header: 'Load', render: (r) => (
                <div className="min-w-[120px]">
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>{r.load} / {r.capacity}</span>
                    <span>{Math.round((r.load / r.capacity) * 100)}%</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-primary-600" style={{ width: `${(r.load / r.capacity) * 100}%` }} />
                  </div>
                </div>
              ) },
              { key: 'deliveries', header: 'Deliveries', render: (r) => <span className="tabular-nums">{r.deliveries}</span> },
              { key: 'zone', header: 'Zone', render: (r) => <span className="text-xs text-slate-600">{r.zone}</span> },
            ]}
          />
        </Card>
      ) : null}

      {tab === 'Orders' ? (
        <div className="grid gap-3 lg:grid-cols-4">
          {columns.map((col) => (
            <div
              key={col.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const [fromId, orderId] = e.dataTransfer.getData('text/plain').split(':');
                if (fromId && orderId) moveOrder(orderId, fromId, col.id);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50/60 p-2"
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">{col.title}</h3>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-inset ring-slate-200">
                  {col.orders.length}
                </span>
              </div>
              <div className="space-y-2">
                {col.orders.map((order) => (
                  <KanbanCard key={order.id} order={order} columnId={col.id} />
                ))}
                {col.orders.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 px-2 py-6 text-center text-[11px] text-slate-400">
                    Drop orders here
                  </p>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {tab === 'Depot inventory' ? (
        <Card>
          <CardHeader title="Depot inventory" subtitle="Full, empty and quarantined stock by brand and size" />
          <DataTable
            caption="Depot inventory"
            keyOf={(r: DemoDataset['depotStock'][number]) => `${r.brandId}-${r.size}`}
            rows={depotStock}
            columns={[
              { key: 'brand', header: 'Brand', render: (r) => (
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-primary-600" aria-hidden />
                  <span className="text-sm font-medium text-slate-800">{r.brandId.toUpperCase()}</span>
                </div>
              ) },
              { key: 'size', header: 'Size', render: (r) => <span className="text-xs text-slate-600">{r.size}</span> },
              { key: 'full', header: 'Full', render: (r) => <span className="tabular-nums font-semibold text-emerald-700">{r.full}</span> },
              { key: 'empty', header: 'Empty', render: (r) => <span className="tabular-nums">{r.empty}</span> },
              { key: 'quar', header: 'Quarantined', render: (r) => <span className="tabular-nums font-semibold text-rose-700">{r.quarantined}</span> },
            ]}
          />
        </Card>
      ) : null}

      {tab === 'Vendors' ? (
        <Card>
          <CardHeader title="Vendors" subtitle={`${vendorDirectory.length} active vendors`} />
          <DataTable
            caption="Vendor list"
            keyOf={(r: DemoDataset['vendorDirectory'][number]) => r.id}
            rows={vendorDirectory}
            columns={[
              { key: 'name', header: 'Vendor', render: (r) => (
                <div>
                  <p className="text-sm font-semibold text-slate-900">{r.name}</p>
                  <p className="text-[11px] text-slate-500">{r.city}</p>
                </div>
              ) },
              { key: 'orders', header: 'Orders', render: (r) => <span className="tabular-nums">{r.orders}</span> },
              { key: 'revenue', header: 'Revenue', render: (r) => <span className="font-semibold tabular-nums">{formatKES(r.revenueKes)}</span> },
              { key: 'balance', header: 'Balance', render: (r) => <span className={cn('tabular-nums', r.balanceKes > 0 ? 'font-semibold text-rose-700' : 'text-emerald-700')}>{formatKES(r.balanceKes)}</span> },
              { key: 'last', header: 'Last order', render: (r) => <span className="text-xs text-slate-500">{r.lastOrder}</span> },
            ]}
          />
        </Card>
      ) : null}

      {tab === 'Payments' ? (
        <div className="grid gap-4 xl:grid-cols-3">
          <div className="grid grid-cols-2 gap-3 xl:col-span-2 xl:grid-cols-2">
            <StatCard label="Collected today" value={formatKES(paymentsSummary.collectedTodayKes)} tone="good" icon={<Wallet className="h-4 w-4 text-emerald-500" aria-hidden />} />
            <StatCard label="Outstanding" value={formatKES(paymentsSummary.outstandingKes)} tone="bad" icon={<CreditCard className="h-4 w-4 text-rose-500" aria-hidden />} />
            <StatCard label="M-Pesa share" value={`${paymentsSummary.mpesaShare}%`} tone="good" hint="Of transactions" />
            <StatCard label="Cash share" value={`${paymentsSummary.cashShare}%`} tone="warn" hint="Reconcile daily" />
          </div>
          <Card>
            <CardHeader title="Payment mix" subtitle="Today" />
            <div className="p-3 sm:p-4">
              <DonutChart data={PAYMENT_MIX} format="percent" />
              <ul className="mt-2 flex justify-center gap-4">
                {PAYMENT_MIX.map((m) => (
                  <li key={m.name} className="flex items-center gap-1.5 text-xs text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: m.color }} aria-hidden />
                    {m.name}
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

function KanbanCard({ order, columnId }: { order: Order; columnId: string }) {
  const { orderTotal } = usePortalData().data;
  const cylinders = order.items.reduce((s, i) => s + i.quantity, 0);
  return (
    <div
      draggable
      onDragStart={(e) => e.dataTransfer.setData('text/plain', `${columnId}:${order.id}`)}
      className="cursor-grab rounded-lg border border-slate-200 bg-white p-2.5 shadow-card active:cursor-grabbing"
    >
      <div className="flex items-start gap-1.5">
        <GripVertical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] font-semibold text-slate-500">{order.orderNumber}</p>
          <p className="truncate text-xs font-semibold text-slate-900">{order.vendorName}</p>
          <p className="mt-0.5 text-[10px] text-slate-500">{cylinders} cylinders</p>
          <div className="mt-1.5 flex items-center justify-between">
            <span className="text-[11px] font-bold tabular-nums text-slate-800">{formatKES(orderTotal(order))}</span>
            <StatusBadge status={order.paymentStatus} />
          </div>
        </div>
      </div>
    </div>
  );
}
