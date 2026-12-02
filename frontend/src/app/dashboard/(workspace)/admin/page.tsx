'use client';

import { useState } from 'react';
import {
  Activity,
  Check,
  ClipboardCheck,
  HeartPulse,
  ScrollText,
  Server,
  UserCog,
  Users,
} from 'lucide-react';
import { Card, CardHeader, StatCard } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PageHeading } from '@/components/dashboard/DashboardShell';
import { formatDateTime, formatNumber } from '@/lib/format';
import {
  adminKpis,
  adminUsers,
  auditLogs,
  pendingApprovals as seedApprovals,
  systemHealth,
} from '@/lib/mock';
import { cn } from '@/lib/cn';

const TABS = ['Users & access', 'Audit logs', 'Integrations & health'] as const;
type Tab = (typeof TABS)[number];

export default function AdminPanelPage() {
  const [tab, setTab] = useState<Tab>('Users & access');
  const [approvals, setApprovals] = useState(seedApprovals);
  const [notice, setNotice] = useState<string | null>(null);

  function approve(id: string, name: string) {
    setApprovals((prev) => prev.filter((a) => a.id !== id));
    setNotice(`Approved ${name}. An onboarding email has been queued.`);
  }

  return (
    <div className="space-y-5">
      <PageHeading
        title="Admin Panel"
        subtitle="Users, approvals, audit trail and platform health. Prototype data."
        action={<StatusBadge status="preview" />}
      />

      <div className="flex flex-wrap items-center gap-2">
        <nav aria-label="Admin sections" className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {['Overview', 'Organizations', 'Users & access', 'Approvals', 'Audit logs', 'Integrations & health', 'Settings'].map((item) => (
            <span key={item} className="inline-flex min-h-[32px] shrink-0 items-center rounded-full bg-white px-3 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-300">
              {item}
            </span>
          ))}
        </nav>
        <span className="text-[11px] text-slate-500">Prototype data · secrets are never displayed</span>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Total users" value={formatNumber(adminKpis.totalUsers)} hint="All roles" icon={<Users className="h-4 w-4 text-primary-500" aria-hidden />} />
        <StatCard label="Active sessions" value={formatNumber(adminKpis.activeSessions)} hint="Right now" tone="good" icon={<Activity className="h-4 w-4 text-emerald-500" aria-hidden />} />
        <StatCard label="System health" value={`${adminKpis.systemHealth}%`} hint="Rolling 30 days" tone="good" icon={<HeartPulse className="h-4 w-4 text-emerald-500" aria-hidden />} />
        <StatCard label="Pending approvals" value={formatNumber(adminKpis.pendingApprovals)} hint="Vendors + licences" tone="warn" icon={<ClipboardCheck className="h-4 w-4 text-amber-500" aria-hidden />} />
      </div>

      {notice ? (
        <div role="status" className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 ring-1 ring-inset ring-emerald-200">
          <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span className="flex-1">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="font-bold" aria-label="Dismiss">×</button>
        </div>
      ) : null}

      <Card>
        <CardHeader title="Pending approvals" subtitle="Vendor registrations and licence renewals" icon={<ClipboardCheck className="h-4 w-4" aria-hidden />} />
        {approvals.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-500">No pending approvals. Queue is clear.</p>
        ) : (
          <ul className="divide-y divide-slate-50">
            {approvals.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-2 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900">{a.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {a.type} · submitted {a.submitted}
                  </p>
                </div>
                <StatusBadge status={a.risk === 'High' ? 'high' : a.risk === 'Medium' ? 'medium' : 'low'} />
                <button
                  type="button"
                  onClick={() => approve(a.id, a.name)}
                  className="min-h-[36px] rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => setNotice(`Opened review for ${a.name}.`)}
                  className="min-h-[36px] rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Review
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div role="tablist" aria-label="Admin sections" className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              'min-h-[40px] shrink-0 rounded-full px-4 text-sm font-medium ring-1 ring-inset',
              tab === t ? 'bg-primary-600 text-white ring-primary-600' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50',
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Users & access' ? (
        <Card>
          <CardHeader
            title="Users & access"
            subtitle={`${adminUsers.length} accounts in this view`}
            icon={<UserCog className="h-4 w-4" aria-hidden />}
            action={
              <button type="button" className="min-h-[36px] rounded-lg bg-primary-600 px-3 text-xs font-semibold text-white hover:bg-primary-700">
                + Invite user
              </button>
            }
          />
          <DataTable
            caption="User management"
            keyOf={(r: (typeof adminUsers)[number]) => r.id}
            rows={adminUsers}
            columns={[
              { key: 'name', header: 'Name', render: (r) => (
                <div>
                  <p className="text-sm font-semibold text-slate-900">{r.name}</p>
                  <p className="text-[11px] text-slate-500">{r.role}</p>
                </div>
              ) },
              { key: 'org', header: 'Organisation', render: (r) => <span className="text-xs text-slate-600">{r.org}</span> },
              { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
              { key: 'last', header: 'Last seen', render: (r) => <span className="whitespace-nowrap text-[11px] text-slate-500">{r.lastSeen}</span> },
              { key: 'actions', header: '', render: (r) => (
                <button type="button" className="min-h-[32px] rounded-lg px-2 text-xs font-semibold text-primary-700 hover:bg-primary-50">
                  Manage
                </button>
              ) },
            ]}
          />
        </Card>
      ) : null}

      {tab === 'Audit logs' ? (
        <Card>
          <CardHeader title="Audit logs" subtitle="Every privileged action, newest first" icon={<ScrollText className="h-4 w-4" aria-hidden />} />
          <DataTable
            caption="Audit logs"
            keyOf={(r: (typeof auditLogs)[number]) => r.id}
            rows={auditLogs}
            columns={[
              { key: 'actor', header: 'Actor', render: (r) => <span className="font-mono text-[11px] text-slate-700">{r.actor}</span> },
              { key: 'action', header: 'Action', render: (r) => <span className="text-sm text-slate-800">{r.action}</span> },
              { key: 'target', header: 'Target', render: (r) => <span className="text-xs text-slate-600">{r.target}</span> },
              { key: 'at', header: 'When', render: (r) => <span className="whitespace-nowrap text-[11px] text-slate-500">{formatDateTime(r.at)}</span> },
            ]}
          />
        </Card>
      ) : null}

      {tab === 'Integrations & health' ? (
        <Card>
          <CardHeader title="Integrations & health" subtitle="Sample service signals — not a live monitoring feed" icon={<Server className="h-4 w-4" aria-hidden />} />
          <DataTable
            caption="System health"
            keyOf={(r: (typeof systemHealth)[number]) => r.id}
            rows={systemHealth}
            columns={[
              { key: 'service', header: 'Service', render: (r) => <span className="text-sm font-medium text-slate-900">{r.service}</span> },
              { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
              { key: 'uptime', header: 'Uptime', render: (r) => <span className="tabular-nums text-sm">{r.uptime}</span> },
              { key: 'latency', header: 'Latency', render: (r) => <span className="tabular-nums text-xs text-slate-600">{r.latency}</span> },
            ]}
          />
        </Card>
      ) : null}
    </div>
  );
}
