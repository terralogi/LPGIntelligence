import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { MODE_COOKIE, type AppMode } from '@/lib/app-mode';

import {
  TOKEN_COOKIE,
  type AuthMembership,
  type AuthUser,
  type DemoAccount,
} from '@/lib/auth';
import { graphqlFetch } from '@/lib/graphql-server';
import { WORKSPACE_ROLES, type Role } from '@/lib/workspaces';

const ME_QUERY = `
  query Me {
    me {
      id
      username
      email
      firstName
      lastName
      name
      initials
      roleLabel
      organization
      isStaff
      isDemo
      memberships {
        role
        organization
        roleLabel
        isDemo
      }
    }
  }
`;

const DEMO_ACCOUNTS_QUERY = `
  query DemoAccounts {
    demoAccounts {
      key
      name
      email
      initials
      roleLabel
      organization
      memberships
    }
  }
`;

export const LOGIN_MUTATION = `
  mutation Login($username: String!, $password: String!) {
    login(username: $username, password: $password) {
      token
      user {
        id
        username
        email
        name
        initials
        roleLabel
        organization
        isDemo
        memberships { role }
      }
    }
  }
`;

export const GOOGLE_AUTH_MUTATION = `
  mutation GoogleAuth($idToken: String!) {
    googleAuth(idToken: $idToken) {
      token
      user {
        id
        username
        email
        name
        initials
        roleLabel
        organization
        isDemo
        memberships { role }
      }
    }
  }
`;

export const DEMO_LOGIN_MUTATION = `
  mutation DemoLogin($accountKey: String!) {
    demoLogin(accountKey: $accountKey) {
      token
      user {
        id
        username
        email
        name
        initials
        roleLabel
        organization
        isDemo
        memberships { role }
      }
    }
  }
`;

function isRole(value: string): value is Role {
  return (WORKSPACE_ROLES as string[]).includes(value);
}

type RawMembership = {
  role: string;
  organization?: string | null;
  roleLabel?: string | null;
  isDemo?: boolean | null;
};

type RawUser = {
  id: string;
  username: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  name: string;
  initials: string;
  roleLabel?: string | null;
  organization?: string | null;
  isStaff?: boolean | null;
  isDemo?: boolean | null;
  memberships?: RawMembership[];
};

export function mapAuthUser(raw: RawUser): AuthUser {
  const membershipDetails: AuthMembership[] = (raw.memberships ?? [])
    .filter((membership) => isRole(membership.role))
    .map((membership) => ({
      role: membership.role as Role,
      organization: membership.organization ?? '',
      roleLabel: membership.roleLabel ?? '',
      isDemo: Boolean(membership.isDemo),
    }));

  return {
    id: raw.id,
    username: raw.username,
    email: raw.email,
    firstName: raw.firstName ?? '',
    lastName: raw.lastName ?? '',
    name: raw.name,
    initials: raw.initials,
    roleLabel: raw.roleLabel ?? membershipDetails[0]?.roleLabel ?? '',
    organization: raw.organization ?? membershipDetails[0]?.organization ?? '',
    isStaff: Boolean(raw.isStaff),
    isDemo: Boolean(raw.isDemo),
    memberships: membershipDetails.map((membership) => membership.role),
    membershipDetails,
  };
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const token = cookies().get(TOKEN_COOKIE)?.value;
  if (!token) return null;

  try {
    const data = await graphqlFetch<{ me: RawUser | null }>(ME_QUERY, undefined, token);
    return data.me ? mapAuthUser(data.me) : null;
  } catch {
    return null;
  }
}

export async function fetchDemoAccounts(): Promise<DemoAccount[]> {
  try {
    const data = await graphqlFetch<{ demoAccounts: DemoAccount[] }>(
      DEMO_ACCOUNTS_QUERY,
    );
    return (data.demoAccounts ?? []).map((account) => ({
      ...account,
      memberships: account.memberships.filter(isRole),
    }));
  } catch {
    return [];
  }
}

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: 60 * 60,
};

export function setAuthCookie(
  response: NextResponse,
  token: string,
  mode: AppMode,
): NextResponse {
  response.cookies.set({ ...COOKIE_OPTIONS, name: TOKEN_COOKIE, value: token });
  response.cookies.set({ ...COOKIE_OPTIONS, name: MODE_COOKIE, value: mode });
  return response;
}

export function clearAuthCookie(response: NextResponse): NextResponse {
  response.cookies.set({ ...COOKIE_OPTIONS, name: TOKEN_COOKIE, value: '', maxAge: 0 });
  response.cookies.set({ ...COOKIE_OPTIONS, name: MODE_COOKIE, value: '', maxAge: 0 });
  return response;
}
