import { redirect } from 'next/navigation';
import { DashboardEntry } from '@/components/dashboard/DashboardEntry';
import { getSessionUser } from '@/lib/demo-session';
import { DEMO_USERS, getUserWorkspaces } from '@/lib/workspaces';

export default function DashboardEntryPage({
  searchParams,
}: {
  searchParams?: { denied?: string };
}) {
  const user = getSessionUser();
  const workspaces = user ? getUserWorkspaces(user) : [];

  if (user && workspaces.length === 1) {
    redirect(workspaces[0].landing);
  }

  return (
    <DashboardEntry
      users={DEMO_USERS}
      user={user}
      workspaces={workspaces}
      denied={searchParams?.denied === '1'}
    />
  );
}
