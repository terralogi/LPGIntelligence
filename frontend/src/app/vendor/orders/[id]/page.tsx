'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Truck,
} from 'lucide-react';
import { MobileHeader } from '@/components/mobile/MobileHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime, formatKES, formatPhone } from '@/lib/format';
import { usePortalData } from '@/lib/data/DataProvider';

export default function VendorOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const { brandById, orderTotal, orders, vendorOrders } = usePortalData().data;
  const order = orders.find((o) => o.id === params.id) ?? vendorOrders[0];
  const total = orderTotal(order);
  const cylinders = order.items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div>
      <MobileHeader
        title={order.orderNumber}
        subtitle={formatDateTime(order.createdAt)}
        backHref="/vendor/orders"
        right={<StatusBadge status={order.status} />}
      />

      <div className="space-y-4 px-4 py-4">
        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-card">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Order total</p>
            <StatusBadge status={order.paymentStatus} />
          </div>
          <p className="mt-1 text-3xl font-extrabold tabular-nums text-slate-900">{formatKES(total)}</p>
          <p className="mt-0.5 text-xs text-slate-500">{cylinders} cylinder(s) · {order.deliveryPreference}</p>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white shadow-card">
          <h2 className="border-b border-slate-100 px-4 py-2.5 text-sm font-bold text-slate-900">Status timeline</h2>
          <ol className="space-y-0 px-4 py-3">
            {order.timeline.map((event, i) => {
              const last = i === order.timeline.length - 1;
              return (
                <li key={event.label} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span
                      className={`grid h-6 w-6 place-items-center rounded-full text-[10px] font-bold ${
                        event.done ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-400 ring-1 ring-inset ring-slate-200'
                      }`}
                    >
                      {event.done ? '✓' : i + 1}
                    </span>
                    {!last ? (
                      <span className={`my-0.5 w-0.5 flex-1 ${event.done ? 'bg-primary-200' : 'bg-slate-200'}`} aria-hidden />
                    ) : null}
                  </div>
                  <div className="pb-4">
                    <p className={`text-xs font-semibold ${event.done ? 'text-slate-900' : 'text-slate-400'}`}>
                      {event.label}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {event.at ? formatDateTime(event.at) : 'Pending'}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {order.driverName ? (
          <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-card">
            <h2 className="text-sm font-bold text-slate-900">Your driver</h2>
            <div className="mt-2 flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-primary-50 text-primary-700">
                <Truck className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">{order.driverName}</p>
                <p className="text-[11px] text-slate-500">
                  {order.vehicle} · {formatPhone(order.driverPhone ?? '')}
                </p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <a
                href={`tel:${order.driverPhone}`}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-primary-600 text-sm font-semibold text-white hover:bg-primary-700"
              >
                <Phone className="h-4 w-4" aria-hidden /> Call
              </a>
              <a
                href={`sms:${order.driverPhone}`}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <MessageCircle className="h-4 w-4" aria-hidden /> Message
              </a>
            </div>
          </section>
        ) : null}

        <section className="rounded-lg border border-slate-200 bg-white shadow-card">
          <h2 className="border-b border-slate-100 px-4 py-2.5 text-sm font-bold text-slate-900">Items</h2>
          <ul className="divide-y divide-slate-50">
            {order.items.map((item) => {
              const brand = brandById(item.brandId);
              return (
                <li key={`${item.brandId}-${item.size}`} className="flex items-center justify-between px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: brand?.color }} aria-hidden />
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        {item.quantity}× {brand?.name} {item.size}
                      </p>
                      <p className="text-[11px] text-slate-500">{formatKES(item.unitPriceKes)} each</p>
                    </div>
                  </div>
                  <p className="text-sm font-semibold tabular-nums text-slate-900">
                    {formatKES(item.unitPriceKes * item.quantity)}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-card">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" aria-hidden />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Delivery location</h2>
              <p className="text-xs text-slate-500">{order.deliveryAddress}</p>
            </div>
          </div>
          <div className="map-grid relative mt-3 h-36 overflow-hidden rounded-lg border border-slate-200">
            <svg className="absolute inset-0 h-full w-full" aria-hidden>
              <path d="M28 108 C 80 80, 120 96, 168 54 S 262 34, 320 20" fill="none" stroke="#1B4578" strokeWidth="3" strokeDasharray="6 6" strokeLinecap="round" />
            </svg>
            <span className="absolute left-6 top-[96px] h-3 w-3 rounded-full bg-primary-600 ring-4 ring-primary-200" aria-hidden />
            <span className="absolute right-8 top-2.5 grid h-7 w-7 place-items-center rounded-full bg-accent-500 text-slate-900 shadow-card">
              <Navigation className="h-3.5 w-3.5" aria-hidden />
            </span>
            <span className="absolute bottom-2 left-2 rounded-md bg-white/90 px-2 py-1 text-[10px] font-semibold text-slate-600 shadow-card">
              Illustrative route · not live GPS tracking
            </span>
          </div>
          <Link
            href="/vendor/orders"
            className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Track on map
          </Link>
        </section>
      </div>
    </div>
  );
}
