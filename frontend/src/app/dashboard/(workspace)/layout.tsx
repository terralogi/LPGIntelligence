import { redirect } from 'next/navigation';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { getSessionUser } from '@/lib/demo-session';
import { getUserWorkspaces } from '@/lib/workspaces';

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const user = getSessionUser();
  if (!user) redirect('/dashboard');

  const workspaces = getUserWorkspaces(user);
  if (workspaces.length === 0) redirect('/dashboard');

  return (
    <DashboardShell user={user} workspaces={workspaces}>
      {children}
    </DashboardShell>
  );
}
