'use client';

import { useEffect, useState } from 'react';
import {
  Activity,
  Building2,
  Check,
  ClipboardCheck,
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
import type { AdminOrganization } from '@/lib/mock';
import type { DemoDataset } from '@/lib/data/provider-types';
import { usePortalData } from '@/lib/data/DataProvider';
import { DEMO_STORAGE_PREFIX } from '@/lib/app-mode';
import { cn } from '@/lib/cn';

const TABS = ['Organizations', 'Users & access', 'Audit logs', 'Integrations & health'] as const;
type Tab = (typeof TABS)[number];

type Approval = DemoDataset['pendingApprovals'][number];
type AdminUserRow = DemoDataset['adminUsers'][number];
type AuditRow = DemoDataset['auditLogs'][number];

const STORAGE_KEY = `${DEMO_STORAGE_PREFIX}admin.state`;

function newId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function AdminPanelPage() {
  const {
    adminKpis,
    adminOrganizations: seedOrganizations,
    adminUsers: seedUsers,
    auditLogs: seedLogs,
    pendingApprovals: seedApprovals,
    systemHealth,
  } = usePortalData().data;
  const [tab, setTab] = useState<Tab>('Organizations');
  const [approvals, setApprovals] = useState<Approval[]>(seedApprovals);
  const [organizations, setOrganizations] = useState<AdminOrganization[]>(seedOrganizations);
  const [users, setUsers] = useState<AdminUserRow[]>(seedUsers);
  const [auditEntries, setAuditEntries] = useState<AuditRow[]>(seedLogs);
  const [notice, setNotice] = useState<string | null>(null);
  const [highlightOrgId, setHighlightOrgId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as {
          approvals?: Approval[];
          organizations?: AdminOrganization[];
          users?: AdminUserRow[];
          auditEntries?: AuditRow[];
        };
        if (Array.isArray(saved.approvals)) setApprovals(saved.approvals);
        if (Array.isArray(saved.organizations)) setOrganizations(saved.organizations);
        if (Array.isArray(saved.users)) setUsers(saved.users);
        if (Array.isArray(saved.auditEntries)) setAuditEntries(saved.auditEntries);
      }
    } catch {
      // Ignore malformed or unavailable local storage.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ approvals, organizations, users, auditEntries }),
      );
    } catch {
      // Ignore storage failures in private mode.
    }
  }, [hydrated, approvals, organizations, users, auditEntries]);

  function approve(approval: Approval) {
    const now = new Date().toISOString();
    const isVendor = approval.type === 'Vendor registration';
    const existing = organizations.find((org) => org.name === approval.name);
    const orgId = existing?.id ?? newId('org');

    if (existing) {
      setOrganizations((prev) =>
        prev.map((org) =>
          org.id === existing.id
            ? {
                ...org,
                status: 'Active',
                updatedAt: now,
                note: isVendor ? 'Vendor approved · invitation pending' : 'Licence renewed by admin',
              }
            : org,
        ),
      );
    } else {
      const created: AdminOrganization = {
        id: orgId,
        name: approval.name,
        type: isVendor ? 'Vendor' : 'Organization',
        status: isVendor ? 'Approved' : 'Active',
        members: isVendor ? 1 : 0,
        updatedAt: now,
        note: isVendor ? 'Approved vendor · invitation pending' : 'Approved by admin',
      };
      setOrganizations((prev) => [created, ...prev]);
    }

    setApprovals((prev) => prev.filter((item) => item.id !== approval.id));

    if (isVendor) {
      const invitedUser: AdminUserRow = {
        id: newId('user'),
        name: `${approval.name} admin`,
        role: 'Vendor Admin',
        org: approval.name,
        status: 'Invited',
        lastSeen: 'Invitation sent',
      };
      setUsers((prev) => [invitedUser, ...prev]);
    }

    setAuditEntries((prev) => [
      {
        id: newId('log'),
        actor: 'admin@lpgintel.co.ke',
        action: isVendor
          ? 'Approved vendor registration'
          : 'Renewed organisation licence',
        target: approval.name,
        at: now,
      },
      ...prev,
    ]);

    setHighlightOrgId(orgId);
    setTab('Organizations');
    setNotice(
      isVendor
        ? `Approved ${approval.name}. Organisation added, admin invitation queued and audit record written.`
        : `Renewed ${approval.name}. Organisation status updated and audit record written.`,
    );
  }

  function reject(approval: Approval) {
    const now = new Date().toISOString();
    setApprovals((prev) => prev.filter((item) => item.id !== approval.id));
    setAuditEntries((prev) => [
      {
        id: newId('log'),
        actor: 'admin@lpgintel.co.ke',
        action: `Rejected ${approval.type.toLowerCase()}`,
        target: approval.name,
        at: now,
      },
      ...prev,
    ]);
    setNotice(`Rejected ${approval.name}. The applicant will be notified with the recorded reason.`);
  }

  const activeOrganizations = organizations.filter((org) => org.status === 'Active' || org.status === 'Approved').length;
  const invitedUsers = users.filter((user) => user.status === 'Invited').length;
  const newlyApproved = organizations.find((org) => org.id === highlightOrgId);

  return (
    <div className="space-y-5">
      <PageHeading
        title="Admin Panel"
        subtitle="Users, approvals, organizations and audit trail. Prototype data."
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
        <StatCard label="Organizations" value={formatNumber(organizations.length)} hint={`${activeOrganizations} active`} icon={<Building2 className="h-4 w-4 text-primary-500" aria-hidden />} />
        <StatCard label="Total users" value={formatNumber(users.length)} hint={`${invitedUsers} invitation(s) pending`} icon={<Users className="h-4 w-4 text-primary-500" aria-hidden />} />
        <StatCard label="Active sessions" value={formatNumber(adminKpis.activeSessions)} hint="Right now" tone="good" icon={<Activity className="h-4 w-4 text-emerald-500" aria-hidden />} />
        <StatCard label="Pending approvals" value={formatNumber(approvals.length)} hint="Vendors + licences" tone={approvals.length ? 'warn' : 'good'} icon={<ClipboardCheck className="h-4 w-4 text-amber-500" aria-hidden />} />
      </div>

      {notice ? (
        <div role="status" className="flex flex-wrap items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 ring-1 ring-inset ring-emerald-200">
          <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1">{notice}</span>
          <button
            type="button"
            onClick={() => setTab('Organizations')}
            className="min-h-[28px] rounded-md bg-white px-2 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-300 hover:bg-emerald-100"
          >
            View organizations
          </button>
          <button type="button" onClick={() => setNotice(null)} className="px-1 font-bold" aria-label="Dismiss">×</button>
        </div>
      ) : null}

      <Card>
        <CardHeader
          title="Pending approvals"
          subtitle={`${approvals.length} awaiting decision · vendor registrations and licence renewals`}
          icon={<ClipboardCheck className="h-4 w-4" aria-hidden />}
        />
        {approvals.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-500">
            No pending approvals. Approved organizations and invitations are now in their tabs.
          </p>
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
                  onClick={() => approve(a)}
                  className="min-h-[36px] rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => setNotice(`Opened review for ${a.name}. No decision recorded yet.`)}
                  className="min-h-[36px] rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Review
                </button>
                <button
                  type="button"
                  onClick={() => reject(a)}
                  className="min-h-[36px] rounded-lg border border-rose-200 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  Reject
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {newlyApproved ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-primary-200 bg-primary-50 px-3 py-2 text-xs text-primary-900">
          <Building2 className="h-4 w-4 shrink-0" aria-hidden />
          <p className="min-w-0 flex-1">
            <span className="font-semibold">{newlyApproved.name}</span> is now {newlyApproved.status.toLowerCase()} · {newlyApproved.note}
          </p>
          <button type="button" onClick={() => setHighlightOrgId(null)} className="font-semibold underline">
            Dismiss
          </button>
        </div>
      ) : null}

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
              tab === t ? 'bg-primary-600 text-white ring-primary-600' : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50',
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Organizations' ? (
        <Card>
          <CardHeader
            title="Organizations"
            subtitle={`${organizations.length} organisation(s) · ${activeOrganizations} active`}
            icon={<Building2 className="h-4 w-4" aria-hidden />}
          />
          <DataTable
            caption="Organizations"
            keyOf={(r: AdminOrganization) => r.id}
            rows={organizations}
            columns={[
              { key: 'name', header: 'Organization', render: (r) => (
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900">{r.name}</p>
                    {r.id === highlightOrgId ? (
                      <span className="rounded-full bg-accent-50 px-2 py-0.5 text-[10px] font-bold text-accent-700 ring-1 ring-inset ring-accent-200">
                        New
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[11px] text-slate-500">{r.note}</p>
                </div>
              ) },
              { key: 'type', header: 'Type', render: (r) => <span className="text-xs text-slate-600">{r.type}</span> },
              { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
              { key: 'members', header: 'Members', render: (r) => <span className="tabular-nums">{r.members}</span> },
              { key: 'updated', header: 'Updated', render: (r) => <span className="whitespace-nowrap text-[11px] text-slate-500">{formatDateTime(r.updatedAt)}</span> },
              { key: 'actions', header: '', render: (r) => (
                <button type="button" className="min-h-[32px] rounded-lg px-2 text-xs font-semibold text-primary-700 hover:bg-primary-50">
                  Manage
                </button>
              ) },
            ]}
          />
        </Card>
      ) : null}

      {tab === 'Users & access' ? (
        <Card>
          <CardHeader
            title="Users & access"
            subtitle={`${users.length} accounts · ${invitedUsers} invitation(s) awaiting acceptance`}
            icon={<UserCog className="h-4 w-4" aria-hidden />}
            action={
              <button type="button" className="min-h-[36px] rounded-lg bg-primary-600 px-3 text-xs font-semibold text-white hover:bg-primary-700">
                + Invite user
              </button>
            }
          />
          <DataTable
            caption="User management"
            keyOf={(r: AdminUserRow) => r.id}
            rows={users}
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
            keyOf={(r: AuditRow) => r.id}
            rows={auditEntries}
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
            keyOf={(r: DemoDataset['systemHealth'][number]) => r.id}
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
