import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { getSessionUser } from '@/lib/auth-server';
import { getAppMode } from '@/lib/app-mode-server';
import { LiveNotConnected } from '@/components/mode/LiveNotConnected';
import { getUserWorkspaces, roleFromPathname } from '@/lib/workspaces';

export const dynamic = 'force-dynamic';

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  if (getAppMode() === 'live') {
    return <LiveNotConnected area="workspace" />;
  }

  const user = await getSessionUser();
  if (!user) redirect('/dashboard');

  const workspaces = getUserWorkspaces(user);
  if (workspaces.length === 0) redirect('/dashboard');

  const pathname = headers().get('x-pathname') ?? '';
  const activeRole = roleFromPathname(pathname);
  if (activeRole && !user.memberships.includes(activeRole)) {
    redirect('/dashboard?denied=1');
  }

  return (
    <DashboardShell user={user} workspaces={workspaces}>
      {children}
    </DashboardShell>
  );
}
