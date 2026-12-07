'use client';

import {
  Activity,
  ClipboardCheck,
  Factory,
  Gauge,
  Layers,
  Wrench,
} from 'lucide-react';
import { Card, CardHeader, StatCard } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PageHeading } from '@/components/dashboard/DashboardShell';
import { GroupedBarChart, TrendAreaChart } from '@/components/ui/charts';
import { formatNumber } from '@/lib/format';
import { usePortalData } from '@/lib/data/DataProvider';

export default function PlantOperatorPage() {
  const { capacitySeries, inspections, plantKpis, refillQueue, weeklyProduction } = usePortalData().data;
  return (
    <div className="space-y-5">
      <PageHeading
        title="Plant Operator"
        subtitle="Nairobi filling plant · capacity, output and safety inspections. Prototype data."
        action={<StatusBadge status="preview" />}
      />

      <div className="flex flex-wrap items-center gap-2">
        <nav aria-label="Plant operator sections" className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {['Overview', 'Intake', 'Refill queue', 'Inspections & holds', 'Dispatch', 'Shift reports'].map((item) => (
            <span key={item} className="inline-flex min-h-[32px] shrink-0 items-center rounded-full bg-white px-3 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-300">
              {item}
            </span>
          ))}
        </nav>
        <span className="text-[11px] text-slate-500">Prototype content · not a plant-control system</span>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Daily capacity" value={formatNumber(plantKpis.dailyCapacity)} hint="Cylinders / day" icon={<Factory className="h-4 w-4 text-primary-500" aria-hidden />} />
        <StatCard label="Accepted output" value={formatNumber(plantKpis.currentOutput)} hint="Filled today" tone="good" icon={<Activity className="h-4 w-4 text-emerald-500" aria-hidden />} />
        <StatCard label="Utilisation" value={`${plantKpis.utilisation}%`} hint="Target 80%" tone="warn" icon={<Gauge className="h-4 w-4 text-amber-500" aria-hidden />} />
        <StatCard label="Outstanding inspections" value={formatNumber(plantKpis.pendingInspections)} hint="Before dispatch" tone="bad" icon={<ClipboardCheck className="h-4 w-4 text-rose-500" aria-hidden />} />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Real-time capacity"
            subtitle="Filled vs inspected today"
            icon={<Layers className="h-4 w-4" aria-hidden />}
          />
          <div className="p-3 sm:p-4">
            <TrendAreaChart
              data={capacitySeries}
              xKey="time"
              series={[
                { key: 'filled', label: 'Filled', color: '#1B4578' },
                { key: 'inspected', label: 'Inspected', color: '#34A853' },
              ]}
            />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Weekly production"
            subtitle="Target vs actual cylinders"
            icon={<Factory className="h-4 w-4" aria-hidden />}
          />
          <div className="p-3 sm:p-4">
            <GroupedBarChart
              data={weeklyProduction}
              xKey="day"
              series={[
                { key: 'target', label: 'Target', color: '#b3c9e3' },
                { key: 'actual', label: 'Actual', color: '#1B4578' },
              ]}
            />
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader title="Refill queue" subtitle="Priority-based processing order" icon={<Layers className="h-4 w-4" aria-hidden />} />
          <DataTable
            caption="Refill queue"
            keyOf={(r: (typeof refillQueue)[number]) => r.id}
            rows={refillQueue}
            columns={[
              { key: 'batch', header: 'Batch', render: (r) => <span className="font-mono text-xs font-semibold">{r.batch}</span> },
              { key: 'brand', header: 'Brand', render: (r) => (
                <div>
                  <p className="text-sm font-medium text-slate-900">{r.brand}</p>
                  <p className="text-[11px] text-slate-500">{r.size}</p>
                </div>
              ) },
              { key: 'qty', header: 'Qty', render: (r) => <span className="tabular-nums">{formatNumber(r.quantity)}</span> },
              { key: 'priority', header: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
              { key: 'eta', header: 'ETA', render: (r) => <span className="text-xs text-slate-600">{r.eta}</span> },
            ]}
          />
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="Inspection tracking" subtitle="Safety checks this shift" icon={<Wrench className="h-4 w-4" aria-hidden />} />
          <DataTable
            caption="Inspection tracking"
            keyOf={(r: (typeof inspections)[number]) => r.id}
            rows={inspections}
            columns={[
              { key: 'serial', header: 'Cylinder', render: (r) => (
                <div>
                  <p className="font-mono text-[11px] font-semibold text-slate-900">{r.serial}</p>
                  <p className="text-[11px] text-slate-500">{r.brand} · {r.size}</p>
                </div>
              ) },
              { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
              { key: 'inspector', header: 'Inspector', render: (r) => <span className="text-xs text-slate-600">{r.inspector}</span> },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}
