import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  DEMO_USER_COOKIE,
  WORKSPACES,
  getUserById,
  type DemoUser,
  type Role,
  type Workspace,
} from '@/lib/workspaces';

export function getSessionUser(): DemoUser | null {
  const raw = cookies().get(DEMO_USER_COOKIE)?.value;
  if (!raw) return null;
  let id = raw;
  try {
    id = decodeURIComponent(raw);
  } catch {
    // Keep the raw value if decoding fails.
  }
  return getUserById(id);
}

export function requireWorkspace(role: Role): { user: DemoUser; workspace: Workspace } {
  const user = getSessionUser();
  if (!user) redirect('/dashboard');
  if (!user.memberships.includes(role)) redirect('/dashboard?denied=1');
  return { user, workspace: WORKSPACES[role] };
}
