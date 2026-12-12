export type Role =
  | 'brand-manager'
  | 'distributor-manager'
  | 'plant-operator'
  | 'epra-regulator'
  | 'admin';

export type WorkspaceNavItem = {
  label: string;
  slug: string;
};

export type Workspace = {
  id: Role;
  title: string;
  shortTitle: string;
  organization: string;
  scope: string;
  landing: string;
  description: string;
  nav: WorkspaceNavItem[];
};

export const WORKSPACE_ROLES: Role[] = [
  'brand-manager',
  'distributor-manager',
  'plant-operator',
  'epra-regulator',
  'admin',
];

// Internal-only workspaces stay reachable by direct URL for authorised users,
// but are not advertised in the shared web dashboard chooser or switcher.
export const INTERNAL_WORKSPACE_ROLES: Role[] = ['epra-regulator', 'admin'];

export const WORKSPACES: Record<Role, Workspace> = {
  'brand-manager': {
    id: 'brand-manager',
    title: 'Brand Manager',
    shortTitle: 'Brand',
    organization: 'Rubis Energy',
    scope: 'Brand · Kenya',
    landing: '/dashboard/brand-manager',
    description: 'Cylinder circulation, partner performance and recognised revenue.',
    nav: [
      { label: 'Overview', slug: 'overview' },
      { label: 'Distribution', slug: 'distribution' },
      { label: 'Partners', slug: 'partners' },
      { label: 'Cylinder traceability', slug: 'traceability' },
      { label: 'Reports', slug: 'reports' },
    ],
  },
  'distributor-manager': {
    id: 'distributor-manager',
    title: 'Distributor Manager',
    shortTitle: 'Depot',
    organization: 'Nairobi Central Depot',
    scope: 'Depot · Nairobi',
    landing: '/dashboard/distributor-manager',
    description: 'Depot stock, orders, fleet assignments and end-of-day reconciliation.',
    nav: [
      { label: 'Overview', slug: 'overview' },
      { label: 'Orders', slug: 'orders' },
      { label: 'Dispatch & fleet', slug: 'dispatch' },
      { label: 'Depot inventory', slug: 'inventory' },
      { label: 'Vendors', slug: 'vendors' },
      { label: 'Payments', slug: 'payments' },
      { label: 'Reports', slug: 'reports' },
    ],
  },
  'plant-operator': {
    id: 'plant-operator',
    title: 'Plant Operator',
    shortTitle: 'Plant',
    organization: 'Nairobi Filling Plant',
    scope: 'Plant · Nairobi',
    landing: '/dashboard/plant-operator',
    description: 'Intake, refill queues, inspections, holds and release records.',
    nav: [
      { label: 'Overview', slug: 'overview' },
      { label: 'Intake', slug: 'intake' },
      { label: 'Refill queue', slug: 'refill' },
      { label: 'Inspections & holds', slug: 'inspections' },
      { label: 'Dispatch', slug: 'dispatch' },
      { label: 'Shift reports', slug: 'reports' },
    ],
  },
  'epra-regulator': {
    id: 'epra-regulator',
    title: 'EPRA Regulator',
    shortTitle: 'EPRA',
    organization: 'EPRA',
    scope: 'Regulator · Kenya',
    landing: '/dashboard/epra-regulator',
    description: 'Regulated entities, inspections, cases and approved reporting.',
    nav: [
      { label: 'Overview', slug: 'overview' },
      { label: 'Regulated entities', slug: 'entities' },
      { label: 'Inspections', slug: 'inspections' },
      { label: 'Cases', slug: 'cases' },
      { label: 'Reports', slug: 'reports' },
      { label: 'Audit access', slug: 'audit' },
    ],
  },
  admin: {
    id: 'admin',
    title: 'Administrator',
    shortTitle: 'Admin',
    organization: 'LPGINTEL',
    scope: 'Platform admin',
    landing: '/dashboard/admin',
    description: 'Access, approvals, integrations and auditable support operations.',
    nav: [
      { label: 'Overview', slug: 'overview' },
      { label: 'Organizations', slug: 'organizations' },
      { label: 'Users & access', slug: 'users' },
      { label: 'Approvals', slug: 'approvals' },
      { label: 'Audit logs', slug: 'audit' },
      { label: 'Integrations & health', slug: 'health' },
      { label: 'Settings', slug: 'settings' },
    ],
  },
};

export function getUserWorkspaces(user: {
  memberships: Role[];
  membershipDetails?: { role: Role; organization: string }[];
}): Workspace[] {
  return user.memberships.map((role) => {
    const membership = user.membershipDetails?.find((item) => item.role === role);
    const workspace = WORKSPACES[role];
    return membership?.organization
      ? { ...workspace, organization: membership.organization }
      : workspace;
  });
}

export function getVisibleWorkspaces(workspaces: Workspace[]): Workspace[] {
  return workspaces.filter(
    (workspace) => !INTERNAL_WORKSPACE_ROLES.includes(workspace.id),
  );
}

export function isInternalWorkspaceRole(role: Role | null): boolean {
  return role !== null && INTERNAL_WORKSPACE_ROLES.includes(role);
}

export function roleFromPathname(pathname: string): Role | null {
  return (
    WORKSPACE_ROLES.find(
      (role) => pathname === `/dashboard/${role}` || pathname.startsWith(`/dashboard/${role}/`),
    ) ?? null
  );
}
