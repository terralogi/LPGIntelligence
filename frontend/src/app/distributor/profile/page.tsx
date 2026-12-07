'use client';

import Link from 'next/link';
import {
  BadgeCheck,
  ChevronRight,
  Banknote,
  LogOut,
  Phone,
  RefreshCw,
  Star,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { MobileHeader } from '@/components/mobile/MobileHeader';
import { InstallAppCard } from '@/components/pwa/InstallAppCard';
import { StatCard } from '@/components/ui/Card';
import { formatKES, formatPhone } from '@/lib/format';
import { usePortalData } from '@/lib/data/DataProvider';

export default function DistributorProfilePage() {
  const { driver } = usePortalData().data;
  return (
    <div>
      <MobileHeader title="Profile" subtitle="Driver account and earnings" />

      <div className="space-y-4 px-4 py-4">
        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-card">
          <div className="flex items-center gap-3">
            <span className="grid h-14 w-14 place-items-center rounded-xl bg-accent-500 text-xl font-extrabold text-slate-900">
              {driver.name
                .split(' ')
                .map((w) => w[0])
                .join('')}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-base font-bold text-slate-900">{driver.name}</p>
              <p className="flex items-center gap-1 text-xs text-slate-500">
                <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
                Driver · {driver.employeeId}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-inset ring-amber-200">
                <Star className="h-3 w-3 fill-current" aria-hidden /> {driver.rating} rating
              </p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <a
              href={`tel:${driver.phone}`}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Phone className="h-4 w-4" aria-hidden /> {formatPhone(driver.phone)}
            </a>
            <div className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-slate-50 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">
              <Truck className="h-4 w-4" aria-hidden /> {driver.vehicle.plate}
            </div>
          </div>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-bold text-slate-900">Performance</h2>
          <div className="grid grid-cols-2 gap-2">
            <StatCard label="Deliveries" value={String(driver.deliveriesThisMonth)} hint="This month" tone="default" icon={<TrendingUp className="h-4 w-4 text-primary-500" aria-hidden />} />
            <StatCard label="On time" value={`${driver.onTimeRate}%`} hint="Last 30 days" tone="good" icon={<BadgeCheck className="h-4 w-4 text-emerald-500" aria-hidden />} />
          </div>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-bold text-slate-900">Earnings</h2>
          <div className="grid grid-cols-2 gap-2">
            <StatCard label="Today" value={formatKES(driver.earnings.todayKes)} tone="accent" icon={<Banknote className="h-4 w-4 text-accent-500" aria-hidden />} />
            <StatCard label="This week" value={formatKES(driver.earnings.weekKes)} tone="default" />
            <StatCard label="This month" value={formatKES(driver.earnings.monthKes)} tone="good" />
            <StatCard label="Pending" value={formatKES(driver.earnings.pendingKes)} hint="Settles Friday" tone="warn" />
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-card">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Truck className="h-4 w-4 text-primary-600" aria-hidden />
            Vehicle
          </h2>
          <dl className="mt-2 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-500">Plate</dt>
              <dd className="font-mono font-semibold text-slate-800">{driver.vehicle.plate}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Model</dt>
              <dd className="font-medium text-slate-800">{driver.vehicle.model}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Cylinder capacity</dt>
              <dd className="font-medium text-slate-800">{driver.vehicle.capacity}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Inspection</dt>
              <dd className="font-medium text-emerald-700">Valid to Mar 2027</dd>
            </div>
          </dl>
        </section>

        <section className="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-card">
          <h2 className="border-b border-slate-100 px-4 py-2.5 text-sm font-bold text-slate-900">Install & sync</h2>
          <div className="divide-y divide-slate-50">
            <InstallAppCard role="distributor" compact />
            <Link href="/distributor/install" className="flex min-h-[44px] items-center gap-3 px-4 py-2.5 hover:bg-slate-50">
              <span className="text-[11px] font-medium text-slate-600">Device instructions</span>
              <ChevronRight className="ml-auto h-4 w-4 text-slate-300" aria-hidden />
            </Link>
            <div className="flex items-center gap-3 px-4 py-3">
              <RefreshCw className="h-4 w-4 text-slate-400" aria-hidden />
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-800">Assignment downloaded</p>
                <p className="text-[11px] text-slate-500">Route for today · saved on this device · 0 pending changes</p>
              </div>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                Synced
              </span>
            </div>
          </div>
        </section>

        <Link
          href="/platforms"
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <LogOut className="h-4 w-4" aria-hidden />
          Switch platform
        </Link>

        <p className="pb-2 text-center text-[11px] text-slate-400">
          LPGINTELLIGENCE Driver · v1.0.0
        </p>
      </div>
    </div>
  );
}
