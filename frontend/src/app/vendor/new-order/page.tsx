'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useMutation } from '@apollo/client';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  MessageCircle,
  Zap,
} from 'lucide-react';
import { MobileHeader } from '@/components/mobile/MobileHeader';
import { CylinderStepper } from '@/components/ui/CylinderStepper';
import { useAppMode } from '@/components/mode/AppModeProvider';
import { formatKES } from '@/lib/format';
import type { CylinderSize } from '@/lib/mock';
import { usePortalData } from '@/lib/data/DataProvider';
import {
  CREATE_ORDER_MUTATION,
  type CreateOrderResult,
} from '@/lib/data/vendor-live';
import { cn } from '@/lib/cn';

const STEPS = ['Brand', 'Cylinders', 'Delivery', 'Confirm'];
type Preference = 'ASAP' | 'Tomorrow' | 'Scheduled';

function startingPrice(prices: Record<CylinderSize, number>) {
  const values = Object.values(prices).filter((value) => value > 0);
  return values.length ? Math.min(...values) : 0;
}

function isoDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function NewOrderPage() {
  const { CYLINDER_SIZES, brands, vendor } = usePortalData().data;
  const { mode } = useAppMode();
  const [createOrder, { loading: submitting }] = useMutation<CreateOrderResult>(
    CREATE_ORDER_MUTATION,
    { refetchQueries: ['VendorLive'] },
  );
  const [step, setStep] = useState(0);
  const [brandId, setBrandId] = useState('');
  const [qty, setQty] = useState<Record<CylinderSize, number>>({
    '3kg': 0,
    '6kg': 0,
    '13kg': 0,
    '22kg': 0,
    '26.5kg': 0,
    '48kg': 0,
  });
  const [empties, setEmpties] = useState(0);
  const [preference, setPreference] = useState<Preference>('ASAP');
  const [scheduledFor, setScheduledFor] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [placed, setPlaced] = useState(false);
  const [placedOrderNumber, setPlacedOrderNumber] = useState<string | null>(
    null,
  );

  const brand = brands.find((b) => b.id === brandId);
  const lines = useMemo(
    () =>
      CYLINDER_SIZES.filter((size) => qty[size] > 0).map((size) => ({
        size,
        quantity: qty[size],
        unitPriceKes: brand?.prices[size] ?? 0,
        lineTotalKes: (brand?.prices[size] ?? 0) * qty[size],
      })),
    [qty, brand, CYLINDER_SIZES],
  );
  const total = lines.reduce((sum, l) => sum + l.lineTotalKes, 0);
  const cylinders = lines.reduce((sum, l) => sum + l.quantity, 0);

  async function next() {
    setError(null);
    if (submitting) return;
    if (step === 0 && !brandId) return setError('Choose a brand to continue.');
    if (step === 1 && cylinders === 0) return setError('Add at least one cylinder.');
    if (step === 2 && preference === 'Scheduled' && !scheduledFor)
      return setError('Pick a delivery date.');
    if (step === 3) {
      if (mode === 'demo') {
        setPlaced(true);
        return;
      }
      if (!brand) return setError('Choose a brand to continue.');
      const deliveryDate =
        preference === 'Scheduled'
          ? scheduledFor
          : isoDate(
              new Date(
                Date.now() +
                  (preference === 'Tomorrow' ? 24 * 60 * 60 * 1000 : 0),
              ),
            );
      try {
        const { data: result } = await createOrder({
          variables: {
            vendorId: vendor.id,
            preferredDeliveryDate: deliveryDate,
            items: lines.map((line) => ({
              brandId: brand.id,
              cylinderSize: line.size,
              quantity: line.quantity,
            })),
          },
        });
        setPlacedOrderNumber(result?.createOrder?.order?.orderNumber ?? null);
        setPlaced(true);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Could not place the order.',
        );
      }
      return;
    }
    setStep((s) => Math.min(3, s + 1));
  }

  if (placed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-primary-600 px-6 text-center text-white">
        <span className="grid h-20 w-20 place-items-center rounded-full bg-white/15">
          <CheckCircle2 className="h-10 w-10 text-emerald-300" aria-hidden />
        </span>
        <h1 className="mt-5 text-2xl font-extrabold">Order submitted</h1>
        <p className="mt-2 max-w-xs text-sm text-primary-100">
          {mode === 'live'
            ? `Order ${placedOrderNumber ?? ''} received. A distributor will confirm it shortly.`
            : 'Demo only — no order was sent to a distributor. In production, an SMS confirms when the driver is on the way.'}
        </p>
        <p className="mt-4 text-3xl font-extrabold tabular-nums">{formatKES(total)}</p>
        <p className="text-xs text-primary-100">{cylinders} cylinder(s) · {brand?.name}</p>
        <Link
          href="/vendor/orders"
          className="mt-8 inline-flex min-h-[48px] w-full max-w-xs items-center justify-center rounded-lg bg-accent-500 text-sm font-bold text-slate-900 hover:bg-accent-400"
        >
          View my orders
        </Link>
        <Link href="/vendor/home" className="mt-3 text-xs font-medium text-primary-100 underline">
          Back to home
        </Link>
      </div>
    );
  }

  return (
    <div>
      <MobileHeader
        title="New order"
        subtitle={`Step ${step + 1} of 4 · ${STEPS[step]}`}
        backHref="/vendor/home"
      />
      <div className="flex gap-1.5 px-4 pt-3" aria-hidden>
        {STEPS.map((s, i) => (
          <span
            key={s}
            className={cn('h-1 flex-1 rounded-full', i <= step ? 'bg-primary-600' : 'bg-slate-200')}
          />
        ))}
      </div>

      <div className="px-4 py-4">
        {step === 0 ? (
          <div>
            <h2 className="text-lg font-bold text-slate-900">Choose a brand</h2>
            <p className="mt-1 text-sm text-slate-500">You can mix sizes within one brand.</p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {brands.map((b) => {
                const active = b.id === brandId;
                return (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setBrandId(b.id)}
                    className={cn(
                      'flex min-h-[96px] flex-col items-start justify-between rounded-lg border p-3 text-left transition-colors',
                      active
                        ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-200'
                        : 'border-slate-200 bg-white hover:bg-slate-50',
                    )}
                  >
                    <span className="flex w-full items-center justify-between">
                      <span className="h-6 w-6 rounded-lg" style={{ backgroundColor: b.color }} aria-hidden />
                      {active ? (
                        <span className="inline-flex items-center rounded-full bg-primary-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          Selected
                        </span>
                      ) : null}
                    </span>
                    <span>
                      <span className="block text-xs font-bold text-slate-900">{b.name}</span>
                      <span className="block text-[11px] text-slate-500">
                        from {formatKES(startingPrice(b.prices))}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {step === 1 ? (
          <div>
            <h2 className="text-lg font-bold text-slate-900">How many cylinders?</h2>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: brand?.color }} aria-hidden />
              {brand?.name} · refill prices in KES
            </p>
            <div className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
              {CYLINDER_SIZES.filter(
                (size) => (brand?.prices[size] ?? 0) > 0,
              ).map((size) => (
                <div key={size} className="flex items-center justify-between gap-2 px-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{size}</p>
                    <p className="text-[11px] text-slate-500">
                      {formatKES(brand?.prices[size] ?? 0)} per refill
                    </p>
                  </div>
                  <CylinderStepper
                    value={qty[size]}
                    onChange={(v) => setQty((prev) => ({ ...prev, [size]: v }))}
                    label={`${size} cylinders`}
                  />
                </div>
              ))}
            </div>
            {cylinders > 0 ? (
              <p className="mt-3 text-right text-sm font-semibold text-slate-900">
                {cylinders} cylinder(s) · {formatKES(total)}
              </p>
            ) : null}

            <div className="mt-4 rounded-lg border border-slate-300 bg-white p-3">
              <p className="text-sm font-semibold text-slate-900">Empty cylinders to offer</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Counted separately from the full cylinders you are ordering.
              </p>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-slate-600">{empties} empty(s) for pickup</span>
                <CylinderStepper value={empties} onChange={setEmpties} max={99} label="empty cylinders" />
              </div>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div>
            <h2 className="text-lg font-bold text-slate-900">Delivery preference</h2>
            <p className="mt-1 text-sm text-slate-500">Most Nairobi orders arrive same day.</p>
            <div className="mt-4 space-y-2.5">
              <OptionCard
                active={preference === 'ASAP'}
                onClick={() => setPreference('ASAP')}
                icon={Zap}
                title="ASAP"
                hint="Next available slot · usually 2–4 hours"
              />
              <OptionCard
                active={preference === 'Tomorrow'}
                onClick={() => setPreference('Tomorrow')}
                icon={Clock}
                title="Tomorrow"
                hint="Any time before 6pm"
              />
              <OptionCard
                active={preference === 'Scheduled'}
                onClick={() => setPreference('Scheduled')}
                icon={CalendarDays}
                title="Schedule"
                hint="Pick a specific date"
              />
            </div>
            {preference === 'Scheduled' ? (
              <div className="mt-3">
                <label htmlFor="date" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Delivery date
                </label>
                <input
                  id="date"
                  type="date"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  className="min-h-[48px] w-full rounded-lg border border-slate-200 px-3 outline-none focus:border-primary-500"
                />
              </div>
            ) : null}
          </div>
        ) : null}

        {step === 3 ? (
          <div>
            <h2 className="text-lg font-bold text-slate-900">Confirm order</h2>
            <p className="mt-1 text-sm text-slate-500">Check everything before sending.</p>

            <div className="mt-4 rounded-lg border border-slate-200 bg-white">
              <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2.5">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: brand?.color }} aria-hidden />
                <p className="text-sm font-semibold text-slate-900">{brand?.name}</p>
                <span className="ml-auto text-[11px] text-slate-500">{cylinders} cylinders</span>
              </div>
              <ul className="divide-y divide-slate-50">
                {lines.map((line) => (
                  <li key={line.size} className="flex items-center justify-between px-3 py-2.5 text-sm">
                    <span className="text-slate-700">
                      {line.quantity}× {line.size} refill
                    </span>
                    <span className="font-semibold tabular-nums text-slate-900">
                      {formatKES(line.lineTotalKes)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2.5">
                <span className="text-sm font-semibold text-slate-900">Total</span>
                <span className="text-base font-extrabold tabular-nums text-primary-700">
                  {formatKES(total)}
                </span>
              </div>
            </div>

            <dl className="mt-3 space-y-1.5 rounded-lg bg-slate-50 px-3 py-2.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Delivery</dt>
                <dd className="font-medium text-slate-800">
                  {preference === 'Scheduled' ? scheduledFor || 'Scheduled' : preference}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Deliver to</dt>
                <dd className="font-medium text-slate-800">
                  {vendor.name}, {vendor.location}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Empty cylinders offered</dt>
                <dd className="font-medium text-slate-800">{empties}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Payment</dt>
                <dd className="font-medium text-slate-800">M-Pesa on delivery</dd>
              </div>
            </dl>

            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Hello, I'd like to order:\n${lines
                  .map((l) => `• ${l.quantity}x ${brand?.name} ${l.size} refill`)
                  .join('\n')}\nEmpty cylinders offered: ${empties}\nTotal: ${formatKES(total)}\nDelivery: ${
                  preference === 'Scheduled' ? scheduledFor : preference
                }\nShop: ${vendor.name}, ${vendor.location}`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-50 text-sm font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200 hover:bg-emerald-100"
            >
              <MessageCircle className="h-4 w-4" aria-hidden />
              Share on WhatsApp
            </a>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 ring-1 ring-inset ring-rose-200">
            {error}
          </p>
        ) : null}
      </div>

      <div className="sticky bottom-0 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="flex gap-2">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="min-h-[48px] rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void next()}
            disabled={submitting}
            className="min-h-[48px] flex-1 rounded-lg bg-accent-500 text-sm font-bold text-slate-900 hover:bg-accent-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting
              ? 'Placing order…'
              : step === 3
                ? `Place order · ${formatKES(total)}`
                : 'Continue'}
          </button>
        </div>
      </div>
    </div>
  );
}

function OptionCard({
  active,
  onClick,
  icon: Icon,
  title,
  hint,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof Zap;
  title: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'flex min-h-[64px] w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors',
        active ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-200' : 'border-slate-200 bg-white hover:bg-slate-50',
      )}
    >
      <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-lg', active ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600')}>
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-slate-900">{title}</span>
        <span className="block text-[11px] text-slate-500">{hint}</span>
      </span>
    </button>
  );
}
