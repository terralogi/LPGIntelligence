export const DEMO_USER_COOKIE = 'lpgintel.demo_user';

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
    organization: 'LPGINTELLIGENCE',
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

export type DemoUser = {
  id: string;
  name: string;
  email: string;
  initials: string;
  roleLabel: string;
  organization: string;
  memberships: Role[];
};

export const DEMO_USERS: DemoUser[] = [
  {
    id: 'u-amina',
    name: 'Amina Mwangi',
    email: 'amina@rubis.co.ke',
    initials: 'AM',
    roleLabel: 'Brand Manager',
    organization: 'Rubis Energy',
    memberships: ['brand-manager'],
  },
  {
    id: 'u-samuel',
    name: 'Samuel Mwangi',
    email: 'samuel@nairobidepot.co.ke',
    initials: 'SM',
    roleLabel: 'Distributor Manager',
    organization: 'Nairobi Central Depot',
    memberships: ['distributor-manager'],
  },
  {
    id: 'u-aisha',
    name: 'Aisha Noor',
    email: 'aisha@nairobifilling.co.ke',
    initials: 'AN',
    roleLabel: 'Plant Operator',
    organization: 'Nairobi Filling Plant',
    memberships: ['plant-operator'],
  },
  {
    id: 'u-daniel',
    name: 'Daniel Kiptoo',
    email: 'daniel@epra.go.ke',
    initials: 'DK',
    roleLabel: 'EPRA Inspector',
    organization: 'EPRA',
    memberships: ['epra-regulator'],
  },
  {
    id: 'u-grace',
    name: 'Grace Njeri',
    email: 'grace@lpgintel.co.ke',
    initials: 'GN',
    roleLabel: 'Platform Administrator',
    organization: 'LPGINTELLIGENCE',
    memberships: ['admin'],
  },
  {
    id: 'u-peter',
    name: 'Peter Otieno',
    email: 'peter@rubis.co.ke',
    initials: 'PO',
    roleLabel: 'Operations Lead',
    organization: 'Rubis Energy · Nairobi Central Depot',
    memberships: ['brand-manager', 'distributor-manager'],
  },
];

export function getUserById(id: string | null | undefined): DemoUser | null {
  if (!id) return null;
  return DEMO_USERS.find((user) => user.id === id) ?? null;
}

export function getUserWorkspaces(user: DemoUser): Workspace[] {
  return user.memberships.map((role) => WORKSPACES[role]);
}

export function roleFromPathname(pathname: string): Role | null {
  return (
    WORKSPACE_ROLES.find(
      (role) => pathname === `/dashboard/${role}` || pathname.startsWith(`/dashboard/${role}/`),
    ) ?? null
  );
}
