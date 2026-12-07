'use client';

import { useState } from 'react';
import {
  Camera,
  Check,
  CreditCard,
  List,
  Map as MapIcon,
  Navigation,
  PenLine,
  ScanLine,
  Truck,
} from 'lucide-react';
import { MobileHeader } from '@/components/mobile/MobileHeader';
import { InstallBanner } from '@/components/pwa/InstallBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDate, formatKES } from '@/lib/format';
import type { RouteStop } from '@/lib/mock';
import { usePortalData } from '@/lib/data/DataProvider';
import { cn } from '@/lib/cn';

type Checklist = RouteStop['checklist'];
const CHECKLIST: { key: keyof Checklist; label: string; icon: typeof ScanLine }[] = [
  { key: 'scan', label: 'Scan', icon: ScanLine },
  { key: 'photo', label: 'Photo', icon: Camera },
  { key: 'signature', label: 'Signature', icon: PenLine },
  { key: 'payment', label: 'Payment', icon: CreditCard },
];

export default function DistributorRoutesPage() {
  const { activeRoute } = usePortalData().data;
  const [view, setView] = useState<'map' | 'list'>('map');
  const [stops, setStops] = useState(activeRoute.stops);
  const [checks, setChecks] = useState<Record<string, Checklist>>(
    Object.fromEntries(activeRoute.stops.map((s) => [s.id, s.checklist])),
  );

  const delivered = stops.filter((s) => s.status === 'delivered').length;
  const revenue = stops.reduce((sum, s) => sum + s.valueKes, 0);
  const planned = stops.reduce((sum, s) => sum + s.cylinders, 0);

  function toggle(stopId: string, key: keyof Checklist) {
    setChecks((prev) => ({
      ...prev,
      [stopId]: { ...prev[stopId], [key]: !prev[stopId][key] },
    }));
  }

  function setStatus(stopId: string, status: RouteStop['status']) {
    setStops((prev) => prev.map((s) => (s.id === stopId ? { ...s, status } : s)));
  }

  return (
    <div>
      <MobileHeader
        title="Today's route"
        subtitle={`Assigned ${formatDate(activeRoute.date)} · ${activeRoute.vehicle}`}
        right={<StatusBadge status={activeRoute.status} />}
      />

      <div className="space-y-6 px-4 py-4">
        <InstallBanner role="distributor" />

        <section className="rounded-xl bg-primary-700 p-4 text-white shadow-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-primary-100">
                Assigned route · {activeRoute.routeNumber}
              </p>
              <p className="text-2xl font-extrabold tabular-nums">{formatKES(revenue)}</p>
              <p className="text-[11px] text-primary-100">Expected collections today</p>
            </div>
            <span className="grid h-11 w-11 place-items-center rounded-lg bg-white/15">
              <Truck className="h-6 w-6" aria-hidden />
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-center">
            <div className="rounded-lg bg-white/10 py-1.5">
              <p className="text-lg font-bold tabular-nums">{delivered} of {stops.length}</p>
              <p className="text-[10px] text-primary-100">Stops completed</p>
            </div>
            <div className="rounded-lg bg-white/10 py-1.5">
              <p className="text-lg font-bold tabular-nums">{planned}</p>
              <p className="text-[10px] text-primary-100">Cylinders to deliver</p>
            </div>
          </div>
          <p className="mt-2 text-[10px] text-primary-100">
            Sample route · not live GPS or traffic. Stop order is assigned by the depot.
          </p>
        </section>

        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            {view === 'map' ? 'Route map' : 'Delivery checklist'}
          </h2>
          <div className="flex rounded-lg bg-slate-100 p-0.5" role="tablist" aria-label="Route view">
            <button
              type="button"
              role="tab"
              aria-selected={view === 'map'}
              onClick={() => setView('map')}
              className={cn(
                'inline-flex min-h-[32px] items-center gap-1 rounded-md px-2.5 text-xs font-semibold',
                view === 'map' ? 'bg-white text-primary-700 shadow-card' : 'text-slate-500',
              )}
            >
              <MapIcon className="h-3.5 w-3.5" aria-hidden /> Map
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'list'}
              onClick={() => setView('list')}
              className={cn(
                'inline-flex min-h-[32px] items-center gap-1 rounded-md px-2.5 text-xs font-semibold',
                view === 'list' ? 'bg-white text-primary-700 shadow-card' : 'text-slate-500',
              )}
            >
              <List className="h-3.5 w-3.5" aria-hidden /> List
            </button>
          </div>
        </div>

        {view === 'map' ? (
          <div className="map-grid relative h-64 overflow-hidden rounded-xl border border-slate-300 shadow-card">
            <svg className="absolute inset-0 h-full w-full" aria-hidden>
              <path
                d="M48 200 C 90 160, 120 168, 150 120 S 220 96, 250 60 S 300 40, 330 28"
                fill="none"
                stroke="#1B4578"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M48 200 C 90 160, 120 168, 150 120 S 220 96, 250 60 S 300 40, 330 28"
                fill="none"
                stroke="#F7941D"
                strokeWidth="4"
                strokeDasharray="2 12"
                strokeLinecap="round"
              />
            </svg>
            {[
              { x: 44, y: 196, label: '1', done: true },
              { x: 146, y: 116, label: '2', done: false },
              { x: 246, y: 56, label: '3', done: false },
              { x: 326, y: 24, label: '4', done: false },
            ].map((m) => (
              <span
                key={m.label}
                className={cn(
                  'absolute grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-xs font-bold shadow-card ring-2 ring-white',
                  m.done ? 'bg-success text-white' : 'bg-primary-600 text-white',
                )}
                style={{ left: m.x, top: m.y }}
              >
                {m.done ? <Check className="h-4 w-4" aria-hidden /> : m.label}
              </span>
            ))}
            <span className="absolute right-4 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-accent-500 text-slate-900 shadow-float ring-2 ring-white">
              <Truck className="h-4 w-4" aria-hidden />
            </span>
            <span className="absolute bottom-2 left-2 rounded-md bg-white/90 px-2 py-1 text-[10px] font-semibold text-slate-600 shadow-card">
              Illustrative · {activeRoute.distanceKm} km planned · not live GPS
            </span>
          </div>
        ) : (
          <div className="space-y-2.5">
            {stops.map((stop) => {
              const c = checks[stop.id];
              const allDone = c.scan && c.photo && c.signature && c.payment;
              return (
                <div key={stop.id} className="rounded-lg border border-slate-200 bg-white shadow-card">
                  <div className="flex items-start gap-2.5 border-b border-slate-100 p-3">
                    <span
                      className={cn(
                        'grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold',
                        stop.status === 'delivered'
                          ? 'bg-success text-white'
                          : stop.status === 'arrived'
                            ? 'bg-accent-500 text-slate-900'
                            : 'bg-primary-600 text-white',
                      )}
                    >
                      {stop.status === 'delivered' ? <Check className="h-4 w-4" aria-hidden /> : stop.sequence}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{stop.vendorName}</p>
                      <p className="truncate text-[11px] text-slate-500">{stop.address}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <StatusBadge status={stop.status} />
                      <p className="mt-1 text-xs font-semibold tabular-nums text-slate-800">{formatKES(stop.valueKes)}</p>
                    </div>
                  </div>

                  <div className="p-3">
                    <div className="grid grid-cols-4 gap-1.5">
                      {CHECKLIST.map((item) => {
                        const done = c[item.key];
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => toggle(stop.id, item.key)}
                            aria-pressed={done}
                            className={cn(
                              'flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-lg border text-[10px] font-semibold',
                              done
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50',
                            )}
                          >
                            <Icon className="h-4 w-4" aria-hidden />
                            {item.label}
                            {done ? <span className="text-[9px]">done</span> : null}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stop.address)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Navigation className="h-4 w-4" aria-hidden /> Navigate
                      </a>
                      {stop.status === 'delivered' ? (
                        <span className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-emerald-50 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          Delivered
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setStatus(stop.id, allDone ? 'delivered' : 'arrived')}
                          className={cn(
                            'inline-flex min-h-[44px] items-center justify-center rounded-lg text-xs font-semibold text-white',
                            allDone ? 'bg-success hover:bg-emerald-700' : 'bg-primary-600 hover:bg-primary-700',
                          )}
                        >
                          {allDone ? 'Complete stop' : stop.status === 'arrived' ? 'Confirm delivery' : 'Arrived'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
