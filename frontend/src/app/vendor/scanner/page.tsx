'use client';

import { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Keyboard,
  PackageX,
  ScanLine,
  TriangleAlert,
} from 'lucide-react';
import { MobileHeader } from '@/components/mobile/MobileHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/States';
import { useAppMode } from '@/components/mode/AppModeProvider';
import { usePortalData } from '@/lib/data/DataProvider';
import { cn } from '@/lib/cn';

type Action = 'sold' | 'empty' | 'damaged';

export default function VendorScanPage() {
  const { brandById, cylinders } = usePortalData().data;
  const { mode } = useAppMode();
  const [scanning, setScanning] = useState(true);
  const [manual, setManual] = useState('');
  const [result, setResult] = useState<Action | null>(null);
  const [activeSerial, setActiveSerial] = useState<string | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const cylinder =
    (activeSerial
      ? cylinders.find((item) => item.serial === activeSerial)
      : null) ?? cylinders[0];

  if (!cylinder) {
    return (
      <div>
        <MobileHeader title="Scan cylinder" subtitle="Point at the QR label" backHref="/vendor/home" />
        <div className="px-4 py-4">
          <EmptyState
            title="No cylinders to scan"
            hint="Cylinders currently held by your shop will appear here."
          />
        </div>
      </div>
    );
  }

  const brand = brandById(cylinder.brandId);

  function reset() {
    setScanning(true);
    setResult(null);
    setLookupError(null);
  }

  function simulateScan() {
    const first = cylinders[0];
    if (!first) return;
    setLookupError(null);
    setActiveSerial(first.serial);
    setScanning(false);
  }

  function lookup() {
    const serial = manual.trim().toLowerCase();
    if (!serial) return;
    const found = cylinders.find(
      (item) => item.serial.toLowerCase() === serial,
    );
    if (!found) {
      setLookupError('No cylinder held by your shop matches that serial.');
      return;
    }
    setLookupError(null);
    setActiveSerial(found.serial);
    setScanning(false);
  }

  return (
    <div>
      <MobileHeader title="Scan cylinder" subtitle="Point at the QR label" backHref="/vendor/home" />

      <div className="px-4 py-4">
        <div className="relative overflow-hidden rounded-xl bg-slate-900 p-5 text-white">
          <div className="relative">
            <div className="mx-auto flex h-56 w-56 items-center justify-center">
              <div className="relative h-48 w-48">
                <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-lg border-l-4 border-t-4 border-accent-400" />
                <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-lg border-r-4 border-t-4 border-accent-400" />
                <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-lg border-b-4 border-l-4 border-accent-400" />
                <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-lg border-b-4 border-r-4 border-accent-400" />
                {scanning ? (
                  <span className="absolute inset-x-3 top-1/2 h-0.5 animate-pulse bg-accent-400 shadow-[0_0_12px_2px_rgba(247,148,29,0.8)]" aria-hidden />
                ) : (
                  <span className="absolute inset-0 grid place-items-center">
                    <CheckCircle2 className="h-12 w-12 text-emerald-400" aria-hidden />
                  </span>
                )}
              </div>
            </div>
            <p className="mt-2 text-center text-xs text-slate-300">
              {scanning ? 'Align the QR code inside the frame' : 'Cylinder recognised'}
            </p>
            <button
              type="button"
              onClick={scanning ? simulateScan : reset}
              className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-white/10 text-sm font-semibold text-white ring-1 ring-inset ring-white/20 hover:bg-white/15"
            >
              <Camera className="h-4 w-4" aria-hidden />
              {scanning ? 'Simulate camera scan' : 'Scan again'}
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-3">
          <Keyboard className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
          <input
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            placeholder="Or type serial number"
            className="min-h-[36px] min-w-0 flex-1 bg-transparent font-mono text-xs outline-none placeholder:font-sans placeholder:text-slate-400"
          />
          <button
            type="button"
            onClick={lookup}
            className="min-h-[36px] rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white"
          >
            Look up
          </button>
        </div>

        {lookupError ? (
          <p
            role="alert"
            className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-inset ring-rose-200"
          >
            {lookupError}
          </p>
        ) : null}

        {!scanning ? (
          <div className="mt-4 space-y-3">
            <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-card">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: brand?.color }} aria-hidden />
                  <div>
                    <p className="text-sm font-bold text-slate-900">{brand?.name}</p>
                    <p className="font-mono text-[11px] text-slate-500">{cylinder.serial}</p>
                  </div>
                </div>
                <StatusBadge status={cylinder.status} />
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-slate-50 px-2.5 py-2">
                  <dt className="text-[10px] uppercase tracking-wide text-slate-400">Size</dt>
                  <dd className="font-semibold text-slate-800">{cylinder.size}</dd>
                </div>
                <div className="rounded-lg bg-slate-50 px-2.5 py-2">
                  <dt className="text-[10px] uppercase tracking-wide text-slate-400">Location</dt>
                  <dd className="truncate font-semibold text-slate-800">{cylinder.location}</dd>
                </div>
                <div className="rounded-lg bg-slate-50 px-2.5 py-2">
                  <dt className="text-[10px] uppercase tracking-wide text-slate-400">Days idle</dt>
                  <dd className="font-semibold text-slate-800">{cylinder.daysIdle}d</dd>
                </div>
                <div className="rounded-lg bg-slate-50 px-2.5 py-2">
                  <dt className="text-[10px] uppercase tracking-wide text-slate-400">Inspection</dt>
                  <dd className={cn('font-semibold', cylinder.inspectionDue ? 'text-rose-700' : 'text-emerald-700')}>
                    {cylinder.inspectionDue ? 'Due' : 'Valid'}
                  </dd>
                </div>
              </dl>
            </section>

            {result ? (
              <div
                role="status"
                className={cn(
                  'flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold ring-1 ring-inset',
                  result === 'damaged'
                    ? 'bg-rose-50 text-rose-800 ring-rose-200'
                    : result === 'empty'
                      ? 'bg-amber-50 text-amber-800 ring-amber-200'
                      : 'bg-emerald-50 text-emerald-800 ring-emerald-200',
                )}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden />
                Marked as {result === 'sold' ? 'sold (full)' : result === 'empty' ? 'empty' : 'damaged'}
                <button type="button" onClick={reset} className="ml-auto text-xs underline">
                  Scan another
                </button>
              </div>
            ) : mode === 'live' ? (
              <div className="rounded-lg bg-slate-50 px-3 py-2.5 text-xs text-slate-600 ring-1 ring-inset ring-slate-200">
                Cylinder lookups use live records. Recording a scan action is
                not connected in this build.
              </div>
            ) : (
              <div className="grid gap-2">
                <ActionButton
                  onClick={() => setResult('sold')}
                  icon={CheckCircle2}
                  label="Mark as sold (full)"
                  hint="Removes one full cylinder from stock"
                  tone="primary"
                />
                <ActionButton
                  onClick={() => setResult('empty')}
                  icon={PackageX}
                  label="Mark as empty"
                  hint="Adds an empty ready for pickup"
                  tone="amber"
                />
                <ActionButton
                  onClick={() => setResult('damaged')}
                  icon={TriangleAlert}
                  label="Report damaged"
                  hint="Flags the cylinder for inspection"
                  tone="rose"
                />
              </div>
            )}
          </div>
        ) : (
          <div className="mt-4 flex items-start gap-2 rounded-lg bg-primary-50 px-3 py-2.5 text-primary-800 ring-1 ring-inset ring-primary-200">
            <ScanLine className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <p className="text-xs leading-relaxed">
              {mode === 'live'
                ? 'Cylinder lookups use live records. Recording a movement is not connected yet.'
                : 'Scanning updates stock in real time and keeps an EPRA audit trail for every cylinder movement.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function ActionButton({
  onClick,
  icon: Icon,
  label,
  hint,
  tone,
}: {
  onClick: () => void;
  icon: typeof CheckCircle2;
  label: string;
  hint: string;
  tone: 'primary' | 'amber' | 'rose';
}) {
  const tones = {
    primary: 'bg-primary-600 text-white hover:bg-primary-700',
    amber: 'bg-amber-400 text-slate-900 hover:bg-amber-500',
    rose: 'bg-rose-600 text-white hover:bg-rose-700',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('flex min-h-[56px] items-center gap-3 rounded-lg px-4 text-left', tones[tone])}
    >
      <Icon className="h-5 w-5 shrink-0" aria-hidden />
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-[11px] opacity-80">{hint}</span>
      </span>
    </button>
  );
}
