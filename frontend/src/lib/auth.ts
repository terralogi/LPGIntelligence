import type { Role } from '@/lib/workspaces';

export const TOKEN_COOKIE = 'lpgintel.token';

export type AuthMembership = {
  role: Role;
  organization: string;
  roleLabel: string;
  isDemo: boolean;
};

export type AuthUser = {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  name: string;
  initials: string;
  roleLabel: string;
  organization: string;
  isStaff: boolean;
  isDemo: boolean;
  memberships: Role[];
  membershipDetails: AuthMembership[];
};

export type DemoAccount = {
  key: string;
  name: string;
  email: string;
  initials: string;
  roleLabel: string;
  organization: string;
  memberships: Role[];
};
