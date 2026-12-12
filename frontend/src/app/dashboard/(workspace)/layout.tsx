import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { PrototypeWorkspaceData } from '@/components/dashboard/PrototypeWorkspaceData';
import { getSessionUser } from '@/lib/auth-server';
import { getAppMode } from '@/lib/app-mode-server';
import { getUserWorkspaces, roleFromPathname } from '@/lib/workspaces';

export const dynamic = 'force-dynamic';

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const pathname = headers().get('x-pathname') ?? '';
  const activeRole = roleFromPathname(pathname);
  const liveMode = getAppMode() === 'live';

  const user = await getSessionUser();
  if (!user) redirect('/dashboard');

  const workspaces = getUserWorkspaces(user);
  if (workspaces.length === 0) redirect('/dashboard');

  if (activeRole && !user.memberships.includes(activeRole)) {
    redirect('/dashboard?denied=1');
  }

  const shell = (
    <DashboardShell user={user} workspaces={workspaces}>
      {children}
    </DashboardShell>
  );

  // Role dashboards are prototype fixtures until each live contract lands.
  return liveMode ? (
    <PrototypeWorkspaceData>{shell}</PrototypeWorkspaceData>
  ) : (
    shell
  );
}
