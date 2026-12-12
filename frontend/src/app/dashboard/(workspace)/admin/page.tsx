'use client';

import { useEffect, useMemo, useState } from 'react';
import { gql, useMutation, useQuery } from '@apollo/client';
import {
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
import { cn } from '@/lib/cn';

const ADMIN_QUERY = gql`
  query AdminDashboard {
    allVendors {
      id
      businessName
      city
      county
      isVerified
      isActive
      createdAt
    }
    allDistributors {
      id
      businessName
      city
      county
      isApproved
      isActive
      createdAt
      drivers {
        id
        fullName
        isApproved
        createdAt
      }
    }
    allFillingPlants {
      id
      name
      city
      county
      isActive
      createdAt
    }
    adminUsers {
      id
      username
      name
      initials
      roleLabel
      organization
      isActive
      isStaff
      isDemo
      dateJoined
      lastLogin
      memberships {
        role
        organization
      }
    }
    adminAuditLogs(limit: 100) {
      id
      action
      target
      actorName
      actorUsername
      createdAt
    }
  }
`;

const APPROVE_DISTRIBUTOR = gql`
  mutation ApproveDepot($id: ID!) {
    approveDistributor(distributorId: $id) {
      ok
    }
  }
`;

const VERIFY_VENDOR = gql`
  mutation VerifyShop($id: ID!) {
    verifyVendor(vendorId: $id) {
      ok
    }
  }
`;

const APPROVE_DRIVER = gql`
  mutation ApproveDriver($id: ID!) {
    approveDriver(driverId: $id) {
      ok
    }
  }
`;

type AdminVendor = {
  id: string;
  businessName: string;
  city: string;
  county: string;
  isVerified: boolean;
  isActive: boolean;
  createdAt: string;
};

type AdminDistributor = {
  id: string;
  businessName: string;
  city: string;
  county: string;
  isApproved: boolean;
  isActive: boolean;
  createdAt: string;
  drivers: {
    id: string;
    fullName: string;
    isApproved: boolean;
    createdAt: string;
  }[];
};

type AdminPlant = {
  id: string;
  name: string;
  city: string;
  county: string;
  isActive: boolean;
  createdAt: string;
};

type AdminUser = {
  id: string;
  username: string;
  name: string;
  initials: string;
  roleLabel: string;
  organization: string;
  isActive: boolean;
  isStaff: boolean;
  isDemo: boolean;
  dateJoined: string;
  lastLogin: string | null;
  memberships: { role: string; organization: string }[];
};

type AdminAudit = {
  id: string;
  action: string;
  target: string;
  actorName: string;
  actorUsername: string;
  createdAt: string;
};

type AdminData = {
  allVendors: AdminVendor[] | null;
  allDistributors: AdminDistributor[] | null;
  allFillingPlants: AdminPlant[] | null;
  adminUsers: AdminUser[] | null;
  adminAuditLogs: AdminAudit[] | null;
};

type Organization = {
  id: string;
  name: string;
  type: string;
  status: string;
  members: number;
  updatedAt: string;
  note: string;
};

type ApprovalKind = 'distributor' | 'vendor' | 'driver';

type Approval = {
  id: string;
  targetId: string;
  kind: ApprovalKind;
  type: string;
  name: string;
  submitted: string;
};

type HealthPayload = {
  mode: string;
  environment: string;
  release: string;
  demoModeConfigured: boolean;
};

type HealthRow = {
  id: string;
  label: string;
  value: string;
  status?: string;
};

const TABS = ['Organizations', 'Users & access', 'Audit logs', 'Integrations & health'] as const;
type Tab = (typeof TABS)[number];

export default function AdminPanelPage() {
  const { data, loading, error, refetch } = useQuery<AdminData>(ADMIN_QUERY, {
    fetchPolicy: 'cache-and-network',
    errorPolicy: 'all',
  });
  const [approveDistributor] = useMutation(APPROVE_DISTRIBUTOR);
  const [verifyVendor] = useMutation(VERIFY_VENDOR);
  const [approveDriver] = useMutation(APPROVE_DRIVER);

  const [tab, setTab] = useState<Tab>('Organizations');
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthPayload | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/health')
      .then((response) => response.json())
      .then((payload: HealthPayload) => {
        if (!cancelled) setHealth(payload);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const organizations = useMemo<Organization[]>(() => {
    const vendors = (data?.allVendors ?? []).map((vendor) => ({
      id: `vendor-${vendor.id}`,
      name: vendor.businessName,
      type: 'Vendor',
      status: !vendor.isActive ? 'Inactive' : vendor.isVerified ? 'Active' : 'Pending',
      members: 1,
      updatedAt: vendor.createdAt,
      note: `${vendor.isVerified ? 'Verified' : 'Unverified'} vendor · ${
        [vendor.city, vendor.county].filter(Boolean).join(', ') || 'No location'
      }`,
    }));
    const depots = (data?.allDistributors ?? []).map((depot) => ({
      id: `depot-${depot.id}`,
      name: depot.businessName,
      type: 'Depot',
      status: !depot.isActive ? 'Inactive' : depot.isApproved ? 'Active' : 'Pending',
      members: 1 + depot.drivers.length,
      updatedAt: depot.createdAt,
      note: `${depot.isApproved ? 'Approved' : 'Pending approval'} depot · ${
        [depot.city, depot.county].filter(Boolean).join(', ') || 'No location'
      }`,
    }));
    const plants = (data?.allFillingPlants ?? []).map((plant) => ({
      id: `plant-${plant.id}`,
      name: plant.name,
      type: 'Plant',
      status: plant.isActive ? 'Active' : 'Inactive',
      members: 0,
      updatedAt: plant.createdAt,
      note: `Filling plant · ${[plant.city, plant.county].filter(Boolean).join(', ') || 'No location'}`,
    }));
    return [...vendors, ...depots, ...plants].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  }, [data]);

  const approvals = useMemo<Approval[]>(() => {
    const vendorApprovals = (data?.allVendors ?? [])
      .filter((vendor) => vendor.isActive && !vendor.isVerified)
      .map((vendor) => ({
        id: `vendor-${vendor.id}`,
        targetId: vendor.id,
        kind: 'vendor' as const,
        type: 'Vendor verification',
        name: vendor.businessName,
        submitted: vendor.createdAt,
      }));

    const depotApprovals = (data?.allDistributors ?? [])
      .filter((depot) => depot.isActive && !depot.isApproved)
      .map((depot) => ({
        id: `depot-${depot.id}`,
        targetId: depot.id,
        kind: 'distributor' as const,
        type: 'Depot registration',
        name: depot.businessName,
        submitted: depot.createdAt,
      }));

    const driverApprovals = (data?.allDistributors ?? []).flatMap((depot) =>
      depot.drivers
        .filter((driver) => !driver.isApproved)
        .map((driver) => ({
          id: `driver-${driver.id}`,
          targetId: driver.id,
          kind: 'driver' as const,
          type: 'Driver approval',
          name: `${driver.fullName} · ${depot.businessName}`,
          submitted: driver.createdAt,
        })),
    );

    return [...vendorApprovals, ...depotApprovals, ...driverApprovals].sort(
      (a, b) => new Date(b.submitted).getTime() - new Date(a.submitted).getTime(),
    );
  }, [data]);

  const users = data?.adminUsers ?? [];
  const auditEntries = data?.adminAuditLogs ?? [];
  const activeOrganizations = organizations.filter(
    (org) => org.status === 'Active',
  ).length;
  const staffUsers = users.filter((user) => user.isStaff).length;
  const loadingData = loading && !data;

  async function approve(approval: Approval) {
    setBusyId(approval.id);
    setErrorMessage(null);
    setNotice(null);
    try {
      if (approval.kind === 'vendor') {
        await verifyVendor({ variables: { id: approval.targetId } });
      } else if (approval.kind === 'distributor') {
        await approveDistributor({ variables: { id: approval.targetId } });
      } else {
        await approveDriver({ variables: { id: approval.targetId } });
      }
      await refetch();
      setNotice(`Approved ${approval.name}.`);
      setTab('Organizations');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not approve this record.',
      );
    } finally {
      setBusyId(null);
    }
  }

  const apiStatus = error ? 'Unavailable' : loading ? 'Checking' : 'Operational';
  const healthRows: HealthRow[] = [
    { id: 'api', label: 'GraphQL API', value: apiStatus, status: apiStatus },
    { id: 'mode', label: 'App mode', value: health?.mode ?? '—' },
    { id: 'environment', label: 'Environment', value: health?.environment ?? '—' },
    { id: 'release', label: 'Release', value: health?.release ?? '—' },
    {
      id: 'demo',
      label: 'Demo configured',
      value: health ? (health.demoModeConfigured ? 'Yes' : 'No') : '—',
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeading
        title="Admin Panel"
        subtitle="Live users, organizations, approvals and audit events from the database."
      />

      {error ? (
        <div role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 ring-1 ring-inset ring-rose-200">
          {error.message}
        </div>
      ) : null}
      {errorMessage ? (
        <div role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 ring-1 ring-inset ring-rose-200">
          {errorMessage}
        </div>
      ) : null}
      {notice ? (
        <div role="status" className="flex flex-wrap items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 ring-1 ring-inset ring-emerald-200">
          <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="px-1 font-bold" aria-label="Dismiss">×</button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <nav aria-label="Admin sections" className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {['Overview', 'Organizations', 'Users & access', 'Approvals', 'Audit logs', 'Integrations & health', 'Settings'].map((item) => (
            <span key={item} className="inline-flex min-h-[32px] shrink-0 items-center rounded-full bg-white px-3 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-300">
              {item}
            </span>
          ))}
        </nav>
        <span className="text-[11px] text-slate-500">Live database records · secrets are never displayed</span>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Organizations" value={formatNumber(organizations.length)} hint={`${activeOrganizations} active`} icon={<Building2 className="h-4 w-4 text-primary-500" aria-hidden />} />
        <StatCard label="Users" value={formatNumber(users.length)} hint={`${users.filter((user) => user.isActive).length} active`} icon={<Users className="h-4 w-4 text-primary-500" aria-hidden />} />
        <StatCard label="Staff accounts" value={formatNumber(staffUsers)} hint="Platform administrators" icon={<UserCog className="h-4 w-4 text-primary-500" aria-hidden />} />
        <StatCard label="Pending approvals" value={formatNumber(approvals.length)} hint="Depots, vendors and drivers" tone={approvals.length ? 'warn' : 'good'} icon={<ClipboardCheck className="h-4 w-4 text-amber-500" aria-hidden />} />
      </div>

      {loadingData ? (
        <p className="rounded-lg border border-slate-300 bg-white p-4 text-sm text-slate-500">
          Loading live admin records…
        </p>
      ) : null}

      <Card>
        <CardHeader
          title="Pending approvals"
          subtitle={`${approvals.length} awaiting decision · depots, vendors and drivers`}
          icon={<ClipboardCheck className="h-4 w-4" aria-hidden />}
        />
        {approvals.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-500">
            No pending approvals.
          </p>
        ) : (
          <ul className="divide-y divide-slate-50">
            {approvals.map((approval) => (
              <li key={approval.id} className="flex flex-wrap items-center gap-2 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900">{approval.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {approval.type} · submitted {formatDateTime(approval.submitted)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void approve(approval)}
                  disabled={busyId !== null}
                  className="min-h-[36px] rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {busyId === approval.id ? 'Approving…' : 'Approve'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div role="tablist" aria-label="Admin sections" className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {TABS.map((item) => (
          <button
            key={item}
            role="tab"
            aria-selected={tab === item}
            type="button"
            onClick={() => setTab(item)}
            className={cn(
              'min-h-[40px] shrink-0 rounded-full px-4 text-sm font-medium ring-1 ring-inset',
              tab === item ? 'bg-primary-600 text-white ring-primary-600' : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50',
            )}
          >
            {item}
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
            keyOf={(row: Organization) => row.id}
            rows={organizations}
            columns={[
              { key: 'name', header: 'Organization', render: (row) => (
                <div>
                  <p className="text-sm font-semibold text-slate-900">{row.name}</p>
                  <p className="text-[11px] text-slate-500">{row.note}</p>
                </div>
              ) },
              { key: 'type', header: 'Type', render: (row) => <span className="text-xs text-slate-600">{row.type}</span> },
              { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
              { key: 'members', header: 'Members', render: (row) => <span className="tabular-nums">{row.members}</span> },
              { key: 'updated', header: 'Created', render: (row) => <span className="whitespace-nowrap text-[11px] text-slate-500">{formatDateTime(row.updatedAt)}</span> },
            ]}
          />
        </Card>
      ) : null}

      {tab === 'Users & access' ? (
        <Card>
          <CardHeader
            title="Users & access"
            subtitle={`${users.length} account(s) · ${users.filter((user) => user.isActive).length} active`}
            icon={<UserCog className="h-4 w-4" aria-hidden />}
          />
          <DataTable
            caption="User management"
            keyOf={(row: AdminUser) => row.id}
            rows={users}
            columns={[
              { key: 'name', header: 'Name', render: (row) => (
                <div>
                  <p className="text-sm font-semibold text-slate-900">{row.name}</p>
                  <p className="text-[11px] text-slate-500">{row.username}</p>
                </div>
              ) },
              { key: 'role', header: 'Role', render: (row) => <span className="text-xs text-slate-600">{row.roleLabel || 'No role'}</span> },
              { key: 'org', header: 'Organisation', render: (row) => <span className="text-xs text-slate-600">{row.organization || '—'}</span> },
              { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.isActive ? 'Active' : 'Inactive'} /> },
              { key: 'last', header: 'Last login', render: (row) => <span className="whitespace-nowrap text-[11px] text-slate-500">{row.lastLogin ? formatDateTime(row.lastLogin) : 'Never'}</span> },
            ]}
          />
        </Card>
      ) : null}

      {tab === 'Audit logs' ? (
        <Card>
          <CardHeader title="Audit logs" subtitle="Real account and approval actions, newest first" icon={<ScrollText className="h-4 w-4" aria-hidden />} />
          {auditEntries.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">
              No audit events recorded yet.
            </p>
          ) : (
            <DataTable
              caption="Audit logs"
              keyOf={(row: AdminAudit) => row.id}
              rows={auditEntries}
              columns={[
                { key: 'actor', header: 'Actor', render: (row) => <span className="font-mono text-[11px] text-slate-700">{row.actorUsername}</span> },
                { key: 'action', header: 'Action', render: (row) => <span className="text-sm text-slate-800">{row.action}</span> },
                { key: 'target', header: 'Target', render: (row) => <span className="text-xs text-slate-600">{row.target || '—'}</span> },
                { key: 'at', header: 'When', render: (row) => <span className="whitespace-nowrap text-[11px] text-slate-500">{formatDateTime(row.createdAt)}</span> },
              ]}
            />
          )}
        </Card>
      ) : null}

      {tab === 'Integrations & health' ? (
        <Card>
          <CardHeader title="Integrations & health" subtitle="Current environment and API status" icon={<Server className="h-4 w-4" aria-hidden />} />
          <DataTable
            caption="System health"
            keyOf={(row: HealthRow) => row.id}
            rows={healthRows}
            columns={[
              { key: 'label', header: 'Check', render: (row) => <span className="text-sm font-medium text-slate-900">{row.label}</span> },
              { key: 'value', header: 'Value', render: (row) => <span className="text-sm text-slate-700">{row.value}</span> },
              { key: 'status', header: 'Status', render: (row) => row.status ? <StatusBadge status={row.status} /> : <span className="text-xs text-slate-400">—</span> },
            ]}
          />
        </Card>
      ) : null}
    </div>
  );
}
