'use client';

import {
  Download,
  FileWarning,
  ShieldAlert,
  ShieldCheck,
  Tags,
  TrendingDown,
} from 'lucide-react';
import { Card, CardHeader, StatCard } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PageHeading } from '@/components/dashboard/DashboardShell';
import { DonutChart, TrendAreaChart } from '@/components/ui/charts';
import { formatNumber } from '@/lib/format';
import { usePortalData } from '@/lib/data/DataProvider';

export default function EpraDashboardPage() {
  const { activeViolations, brandCompliance, regulatorKpis, violationTrend, violationTypes } = usePortalData().data;
  return (
    <div className="space-y-5">
      <PageHeading
        title="EPRA Regulator"
        subtitle="Read-only oversight across licensed LPG brands in Kenya. Prototype data — not an official EPRA finding."
        action={
          <div className="flex items-center gap-2">
            <StatusBadge status="verified" />
            <button
              type="button"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-primary-600 px-3.5 text-sm font-semibold text-white hover:bg-primary-700"
            >
              <Download className="h-4 w-4" aria-hidden />
              Export compliance report
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <nav aria-label="EPRA sections" className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {['Overview', 'Regulated entities', 'Inspections', 'Cases', 'Reports', 'Audit access'].map((item) => (
            <span key={item} className="inline-flex min-h-[32px] shrink-0 items-center rounded-full bg-white px-3 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-300">
              {item}
            </span>
          ))}
        </nav>
      </div>

      <div role="note" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
        Illustrative sample data. Scores and counts are not official compliance ratings; a
        document upload is not authoritative verification, and reported concerns are not
        confirmed violations.
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Monitored brands" value={formatNumber(regulatorKpis.monitoredBrands)} hint="Licensed operators" icon={<Tags className="h-4 w-4 text-primary-500" aria-hidden />} />
        <StatCard label="Open cases" value={formatNumber(regulatorKpis.activeViolations)} hint="Open + investigating" tone="bad" icon={<ShieldAlert className="h-4 w-4 text-rose-500" aria-hidden />} />
        <StatCard label="Compliance rate" value={`${regulatorKpis.complianceRate}%`} hint="+4 pts this quarter" tone="good" icon={<ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden />} />
        <StatCard label="Inspections" value={formatNumber(regulatorKpis.inspectionsThisMonth)} hint="This month" icon={<FileWarning className="h-4 w-4 text-amber-500" aria-hidden />} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Reported concern trend"
            subtitle="Last 6 months · recorded violations"
            icon={<TrendingDown className="h-4 w-4" aria-hidden />}
            action={
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                −56% since July
              </span>
            }
          />
          <div className="p-3 sm:p-4">
            <TrendAreaChart
              data={violationTrend}
              xKey="month"
              series={[{ key: 'violations', label: 'Violations', color: '#EA4335' }]}
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Reported issue types" subtitle="Share of active cases" icon={<ShieldAlert className="h-4 w-4" aria-hidden />} />
          <div className="p-3 sm:p-4">
            <DonutChart data={violationTypes} format="percent" />
            <ul className="mt-2 space-y-1">
              {violationTypes.map((v) => (
                <li key={v.name} className="flex items-center gap-1.5 text-xs text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: v.color }} aria-hidden />
                  <span className="flex-1 truncate">{v.name}</span>
                  <span className="font-semibold tabular-nums text-slate-800">{v.value}%</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Brand compliance indicators" subtitle="Scores and open violations" icon={<ShieldCheck className="h-4 w-4" aria-hidden />} />
          <DataTable
            caption="Brand compliance"
            keyOf={(r: (typeof brandCompliance)[number]) => r.id}
            rows={brandCompliance}
            columns={[
              { key: 'brand', header: 'Brand', render: (r) => (
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: r.color }} aria-hidden />
                  <div>
                    <p className="text-sm font-medium text-slate-900">{r.name}</p>
                    <p className="font-mono text-[11px] text-slate-500">{r.code}</p>
                  </div>
                </div>
              ) },
              { key: 'score', header: 'Score', render: (r) => <ScorePill score={r.score} /> },
              { key: 'violations', header: 'Open', render: (r) => <span className="tabular-nums">{r.violations}</span> },
              { key: 'trend', header: 'Trend', render: (r) => (
                <span className={`text-xs font-semibold ${r.trend >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {r.trend >= 0 ? '▲' : '▼'} {Math.abs(r.trend)}
                </span>
              ) },
            ]}
          />
        </Card>

        <Card>
          <CardHeader title="Reported cases" subtitle="Severity and resolution tracking" icon={<ShieldAlert className="h-4 w-4" aria-hidden />} />
          <DataTable
            caption="Active violations"
            keyOf={(r: (typeof activeViolations)[number]) => r.id}
            rows={activeViolations}
            columns={[
              { key: 'brand', header: 'Brand / type', render: (r) => (
                <div>
                  <p className="text-sm font-medium text-slate-900">{r.brand}</p>
                  <p className="text-[11px] text-slate-500">{r.type} · {r.location}</p>
                </div>
              ) },
              { key: 'severity', header: 'Severity', render: (r) => <StatusBadge status={r.severity} /> },
              { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
              { key: 'reported', header: 'Reported', render: (r) => <span className="whitespace-nowrap text-[11px] text-slate-500">{r.reported}</span> },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}

function ScorePill({ score }: { score: number }) {
  const tone =
    score >= 95
      ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
      : score >= 90
        ? 'bg-amber-50 text-amber-800 ring-amber-200'
        : 'bg-rose-50 text-rose-700 ring-rose-200';
  return (
    <span className={`inline-flex min-h-[24px] items-center rounded-full px-2.5 text-xs font-bold tabular-nums ring-1 ring-inset ${tone}`}>
      {score}
    </span>
  );
}
