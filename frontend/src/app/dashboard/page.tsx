import { redirect } from 'next/navigation';
import { DashboardEntry } from '@/components/dashboard/DashboardEntry';
import { getSessionUser } from '@/lib/auth-server';
import { getUserWorkspaces } from '@/lib/workspaces';

export const dynamic = 'force-dynamic';

export default async function DashboardEntryPage({
  searchParams,
}: {
  searchParams?: { denied?: string };
}) {
  const user = await getSessionUser();
  const workspaces = user ? getUserWorkspaces(user) : [];

  if (user && workspaces.length === 1) {
    redirect(workspaces[0].landing);
  }

  return (
    <DashboardEntry
      user={user}
      workspaces={workspaces}
      denied={searchParams?.denied === '1'}
    />
  );
}
