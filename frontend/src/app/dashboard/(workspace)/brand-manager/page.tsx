'use client';

import {
  Clock,
  Download,
  Flame,
  MapPin,
  Store,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Card, CardHeader, StatCard } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { PageHeading } from '@/components/dashboard/DashboardShell';
import { DonutChart, GroupedBarChart, TrendAreaChart } from '@/components/ui/charts';
import { formatKES, formatNumber } from '@/lib/format';
import { usePortalData } from '@/lib/data/DataProvider';

export default function BrandManagerPage() {
  const { brandManagerKpis, cylinderMapMarkers, monthlyRevenue, regionalDistribution, sizeDistribution, topDistributors } = usePortalData().data;
  return (
    <div className="space-y-5">
      <PageHeading
        title="Brand Manager"
        subtitle="Cylinder circulation, partner performance and recognised revenue across Kenya. Prototype data."
        action={
          <button
            type="button"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-primary-600 px-3.5 text-sm font-semibold text-white hover:bg-primary-700"
          >
            <Download className="h-4 w-4" aria-hidden />
            Export report
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <nav aria-label="Brand manager sections" className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {['Overview', 'Distribution', 'Partners', 'Cylinder traceability', 'Reports'].map((item) => (
            <span
              key={item}
              className="inline-flex min-h-[32px] shrink-0 items-center rounded-full bg-white px-3 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-300"
            >
              {item}
            </span>
          ))}
        </nav>
        <span className="text-[11px] text-slate-500">Prototype content · as of 02 Dec 2026, 09:42 EAT</span>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Net recognised revenue"
          value={formatKES(brandManagerKpis.revenueKes)}
          hint="+18% vs last year"
          tone="good"
          icon={<Wallet className="h-4 w-4 text-primary-500" aria-hidden />}
        />
        <StatCard
          label="Active vendors"
          value={formatNumber(brandManagerKpis.activeVendors)}
          hint="+64 this month"
          icon={<Store className="h-4 w-4 text-accent-500" aria-hidden />}
        />
        <StatCard
          label="Confirmed cylinders delivered"
          value={formatNumber(brandManagerKpis.cylindersDistributed)}
          hint="Full + refills"
          icon={<Flame className="h-4 w-4 text-accent-500" aria-hidden />}
        />
        <StatCard
          label="Avg fulfillment duration"
          value={`${brandManagerKpis.avgDeliveryHours} h`}
          hint="Target < 5 h"
          tone="warn"
          icon={<Clock className="h-4 w-4 text-amber-500" aria-hidden />}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Revenue trend"
            subtitle="Last 6 months · KES millions"
            icon={<TrendingUp className="h-4 w-4" aria-hidden />}
            action={
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                +18% growth
              </span>
            }
          />
          <div className="p-3 sm:p-4">
            <TrendAreaChart
              data={monthlyRevenue}
              series={[
                { key: 'revenue', label: 'Revenue', color: '#1B4578' },
                { key: 'target', label: 'Target', color: '#F7941D' },
              ]}
              format="millions"
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Regional distribution" subtitle="Share of cylinders by region" icon={<MapPin className="h-4 w-4" aria-hidden />} />
          <div className="p-3 sm:p-4">
            <DonutChart data={regionalDistribution} format="percent" />
            <ul className="mt-2 grid grid-cols-2 gap-1.5">
              {regionalDistribution.map((r) => (
                <li key={r.name} className="flex items-center gap-1.5 text-xs text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: r.color }} aria-hidden />
                  <span className="flex-1 truncate">{r.name}</span>
                  <span className="font-semibold tabular-nums text-slate-800">{r.value}%</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Cylinder distribution by size" subtitle="Units in circulation" icon={<Flame className="h-4 w-4" aria-hidden />} />
          <div className="p-3 sm:p-4">
            <GroupedBarChart
              data={sizeDistribution}
              xKey="size"
              series={[{ key: 'cylinders', label: 'Cylinders', color: '#1B4578' }]}
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Cylinder tracking map" subtitle="Kenya-wide circulation by city" icon={<MapPin className="h-4 w-4" aria-hidden />} />
          <div className="map-grid relative m-3 h-[268px] overflow-hidden rounded-lg border border-slate-300 sm:m-4">
            <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full opacity-30" aria-hidden preserveAspectRatio="none">
              <path d="M30 5 L55 10 L70 24 L78 44 L70 66 L60 86 L42 96 L28 78 L20 54 L12 34 Z" fill="#b3c9e3" stroke="#1B4578" strokeWidth="0.6" />
            </svg>
            {cylinderMapMarkers.map((m) => {
              const tone =
                m.tone === 'accent'
                  ? 'bg-accent-500'
                  : m.tone === 'success'
                    ? 'bg-success'
                    : m.tone === 'warning'
                      ? 'bg-warning'
                      : 'bg-primary-600';
              return (
                <button
                  key={m.id}
                  type="button"
                  title={`${m.city}: ${formatNumber(m.cylinders)} cylinders`}
                  className="group absolute -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${m.x}%`, top: `${m.y}%` }}
                >
                  <span className={`block h-4 w-4 rounded-full ${tone} ring-4 ring-white shadow-card transition-transform group-hover:scale-125`} aria-hidden />
                  <span className="absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-md bg-white/95 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 shadow-card">
                    {m.city} · {formatNumber(m.cylinders)}
                  </span>
                </button>
              );
            })}
            <span className="absolute bottom-2 right-2 rounded-md bg-white/90 px-2 py-1 text-[10px] text-slate-500 shadow-card">
              Hover a marker for volumes
            </span>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Top distributors" subtitle="Ranked by revenue this quarter" />
        <DataTable
          caption="Top distributors"
          keyOf={(r: (typeof topDistributors)[number]) => r.id}
          rows={topDistributors}
          columns={[
            { key: 'name', header: 'Distributor', render: (r) => (
              <div>
                <p className="text-sm font-semibold text-slate-900">{r.name}</p>
                <p className="text-[11px] text-slate-500">{r.city}</p>
              </div>
            ) },
            { key: 'orders', header: 'Orders', render: (r) => <span className="tabular-nums">{formatNumber(r.orders)}</span> },
            { key: 'revenue', header: 'Revenue', render: (r) => <span className="font-semibold tabular-nums">{formatKES(r.revenueKes)}</span> },
            { key: 'compliance', header: 'Compliance', render: (r) => <CompliancePill score={r.compliance} /> },
            { key: 'trend', header: 'Trend', render: (r) => (
              <span className={`text-xs font-semibold ${r.trend >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                {r.trend >= 0 ? '▲' : '▼'} {Math.abs(r.trend)}%
              </span>
            ) },
          ]}
        />
      </Card>
    </div>
  );
}

function CompliancePill({ score }: { score: number }) {
  const tone =
    score >= 95
      ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
      : score >= 90
        ? 'bg-amber-50 text-amber-800 ring-amber-200'
        : 'bg-rose-50 text-rose-700 ring-rose-200';
  return (
    <span className={`inline-flex min-h-[24px] items-center rounded-full px-2.5 text-xs font-bold tabular-nums ring-1 ring-inset ${tone}`}>
      {score}%
    </span>
  );
}
