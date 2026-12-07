'use client';

import Link from 'next/link';
import { ChevronRight, Flame } from 'lucide-react';
import type { Order } from '@/lib/mock';
import { usePortalData } from '@/lib/data/DataProvider';
import { formatKES, formatRelative } from '@/lib/format';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function OrderCard({
  order,
  href,
  showVendor = false,
}: {
  order: Order;
  href?: string;
  showVendor?: boolean;
}) {
  const { brandById, orderTotal } = usePortalData().data;
  const total = orderTotal(order);
  const cylinders = order.items.reduce((s, i) => s + i.quantity, 0);

  const body = (
    <div className="rounded-lg border border-slate-300 bg-white p-3 shadow-card transition-colors hover:border-primary-300">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-xs font-semibold text-slate-900">
            {order.orderNumber}
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {showVendor ? order.vendorName : `${cylinders} cylinder(s)`} · {formatRelative(order.createdAt)}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {order.items.map((item) => {
          const brand = brandById(item.brandId);
          return (
            <span
              key={`${item.brandId}-${item.size}`}
              className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700 ring-1 ring-inset ring-slate-200"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: brand?.color ?? '#1B4578' }}
                aria-hidden
              />
              {item.quantity}× {brand?.code ?? ''} {item.size}
            </span>
          );
        })}
      </div>

      <div className="mt-2.5 flex items-end justify-between gap-2 border-t border-slate-100 pt-2">
        <div>
          <p className="text-[10px] uppercase tracking-wide text-slate-400">Total</p>
          <p className="text-sm font-bold tabular-nums text-slate-900">{formatKES(total)}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={order.paymentStatus} />
          {href ? <ChevronRight className="h-4 w-4 text-slate-300" aria-hidden /> : null}
        </div>
      </div>
    </div>
  );

  if (!href) return body;
  return (
    <Link href={href} className="block" aria-label={`View order ${order.orderNumber}`}>
      {body}
    </Link>
  );
}

export function BrandDot({ brandId }: { brandId: string }) {
  const { brandById } = usePortalData().data;
  const brand = brandById(brandId);
  return (
    <span
      className="inline-flex items-center gap-1 text-xs text-slate-600"
      title={brand?.name}
    >
      <Flame className="h-3 w-3" style={{ color: brand?.color }} aria-hidden />
      {brand?.code}
    </span>
  );
}
