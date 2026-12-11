'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@apollo/client';
import { ArrowRight, CheckCircle2, Info, MapPin, Package, ShieldCheck } from 'lucide-react';
import { MobileHeader } from '@/components/mobile/MobileHeader';
import { CylinderStepper } from '@/components/ui/CylinderStepper';
import { formatKES } from '@/lib/format';
import type { CylinderSize } from '@/lib/domain-types';
import { usePortalData } from '@/lib/data/DataProvider';
import {
  LIVE_BRANDS_QUERY,
  mapLiveBrands,
  sizesWithPrices,
  type LiveBrandsResult,
} from '@/lib/data/live-brands';
import { useAppMode } from '@/components/mode/AppModeProvider';
import { cn } from '@/lib/cn';

const LOCATIONS = ['Karen', 'Kilimani', 'Westlands', 'Ngong Road', 'Mombasa Road'];
const DELIVERY_FEE = 300;

export default function CustomerOnboardingPage() {
  const portalData = usePortalData();
  const { mode } = useAppMode();
  const { data: liveBrands } = useQuery<LiveBrandsResult>(LIVE_BRANDS_QUERY, {
    skip: mode !== 'live',
    fetchPolicy: 'cache-and-network',
    errorPolicy: 'all',
  });
  const demoData = mode === 'demo' ? portalData.data : null;
  const brands = demoData
    ? demoData.brands
    : mapLiveBrands(liveBrands?.allBrands);
  const cylinderSizes = demoData
    ? demoData.CYLINDER_SIZES
    : sizesWithPrices(brands, ['6kg', '13kg', '22kg', '48kg']);

  const [location, setLocation] = useState('Karen');
  const [brandId, setBrandId] = useState('rubis');
  const [size, setSize] = useState<CylinderSize>('13kg');
  const [quantity, setQuantity] = useState(1);
  const [previewed, setPreviewed] = useState(false);

  const brand = brands.find((item) => item.id === brandId) ?? brands[0];

  if (!brand) {
    return (
      <div className="mx-auto min-h-screen w-full max-w-md bg-background shadow-float">
        <MobileHeader
          title="Customer catalogue"
          subtitle="Find and order LPG nearby"
          backHref="/"
        />
        <div className="space-y-4 px-4 py-4">
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-sm leading-relaxed text-amber-900">
            No brands with pricing are available yet. Contact support to finish
            setting up the customer catalogue.
          </p>
          <Link
            href="/"
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to landing
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
    );
  }

  const unitPrice = brand.prices[size] ?? 0;
  const total = unitPrice * quantity + DELIVERY_FEE;

  return (
    <div className="mx-auto min-h-screen w-full max-w-md bg-background shadow-float">
      <MobileHeader
        title="Customer catalogue"
        subtitle="Find and order LPG nearby"
        backHref="/"
        right={
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
            Catalogue
          </span>
        }
      />

      <div className="space-y-4 px-4 py-4">
        <section className="rounded-xl bg-primary-700 p-4 text-white shadow-card">
          <p className="text-xs font-medium text-primary-100">Order LPG near you</p>
          <p className="mt-1 text-2xl font-extrabold">Refill without the runaround.</p>
          <p className="mt-1 text-xs text-primary-100">
            Choose a shop nearby, compare cylinder sizes and follow your delivery request.
          </p>
        </section>

        <section>
          <h2 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <MapPin className="h-4 w-4 text-primary-600" aria-hidden />
            Delivery area
          </h2>
          <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1">
            {LOCATIONS.map((area) => (
              <button
                key={area}
                type="button"
                aria-pressed={location === area}
                onClick={() => setLocation(area)}
                className={cn(
                  'min-h-[36px] shrink-0 rounded-full px-3 text-xs font-semibold ring-1 ring-inset',
                  location === area
                    ? 'bg-primary-600 text-white ring-primary-600'
                    : 'bg-white text-slate-600 ring-slate-300',
                )}
              >
                {area}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-bold text-slate-900">Choose a brand</h2>
          <div className="grid grid-cols-3 gap-2">
            {brands.slice(0, 3).map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={brandId === item.id}
                onClick={() => setBrandId(item.id)}
                className={cn(
                  'flex min-h-[64px] flex-col items-start justify-between rounded-lg border p-2.5 text-left',
                  brandId === item.id
                    ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-200'
                    : 'border-slate-300 bg-white',
                )}
              >
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} aria-hidden />
                <span className="text-[11px] font-semibold text-slate-800">{item.name}</span>
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-bold text-slate-900">Cylinder size</h2>
          <div className="flex flex-wrap gap-1.5">
            {cylinderSizes.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={size === option}
                onClick={() => setSize(option)}
                className={cn(
                  'min-h-[40px] rounded-lg px-3 text-xs font-semibold ring-1 ring-inset',
                  size === option
                    ? 'bg-primary-600 text-white ring-primary-600'
                    : 'bg-white text-slate-600 ring-slate-300',
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-lg border border-slate-300 bg-white p-4 shadow-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">Quantity</p>
              <p className="text-sm font-semibold text-slate-900">
                {brand.name} · {size}
              </p>
              <p className="text-[11px] text-slate-500">{formatKES(unitPrice)} per refill</p>
            </div>
            <CylinderStepper
              value={quantity}
              onChange={setQuantity}
              min={1}
              max={20}
              label={`${size} cylinders`}
            />
          </div>

          <dl className="mt-3 space-y-1 border-t border-slate-100 pt-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-500">Refill</dt>
              <dd className="font-medium text-slate-800">{formatKES(unitPrice * quantity)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Delivery</dt>
              <dd className="font-medium text-slate-800">{formatKES(DELIVERY_FEE)}</dd>
            </div>
            <div className="flex justify-between pt-1 text-sm">
              <dt className="font-semibold text-slate-900">Estimated total</dt>
              <dd className="font-extrabold tabular-nums text-primary-700">{formatKES(total)}</dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={() => setPreviewed(true)}
            className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-accent-500 text-sm font-bold text-slate-900 hover:bg-accent-400"
          >
            <Package className="h-4 w-4" aria-hidden />
            Review request
          </button>

          {previewed ? (
            <div role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-emerald-800 ring-1 ring-inset ring-emerald-200">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <CheckCircle2 className="h-4 w-4" aria-hidden />
                Request reviewed
              </p>
              <p className="mt-1 text-xs">
                Ordering will be enabled once customer accounts go live. A participating
                shop would then confirm availability and a delivery window.
              </p>
            </div>
          ) : null}
        </section>

        <div className="flex items-start gap-2 rounded-lg bg-primary-50 px-3 py-2.5 text-primary-800 ring-1 ring-inset ring-primary-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p className="text-xs leading-relaxed">
            Catalogue prices and availability are representative and depend on
            participating operators.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg bg-white px-3 py-2.5 text-xs text-slate-600 ring-1 ring-inset ring-slate-300">
          <ShieldCheck className="h-4 w-4 text-primary-600" aria-hidden />
          M-Pesa and customer accounts are not connected yet.
        </div>

        <Link
          href="/"
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Back to landing
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
