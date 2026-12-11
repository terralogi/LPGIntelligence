import { notFound, redirect } from 'next/navigation';

import { DashboardEntry } from '@/components/dashboard/DashboardEntry';
import { getSessionUser } from '@/lib/auth-server';
import {
  WORKSPACES,
  WORKSPACE_ROLES,
  getUserWorkspaces,
  type Role,
} from '@/lib/workspaces';

export const dynamic = 'force-dynamic';

function isRole(value: string): value is Role {
  return (WORKSPACE_ROLES as string[]).includes(value);
}

export default async function DashboardRoleSignInPage({
  params,
}: {
  params: { role: string };
}) {
  if (!isRole(params.role)) notFound();

  const workspace = WORKSPACES[params.role];
  const user = await getSessionUser();
  if (user) {
    const workspaces = getUserWorkspaces(user);
    if (workspaces.some((item) => item.id === workspace.id)) {
      redirect(workspace.landing);
    }
    redirect('/dashboard?denied=1');
  }

  return (
    <DashboardEntry
      user={null}
      workspaces={[workspace]}
      denied={false}
      workspace={workspace}
      nextPath={workspace.landing}
    />
  );
}
