import { redirect } from 'next/navigation';
import { DashboardEntry } from '@/components/dashboard/DashboardEntry';
import {
  getSessionDriver,
  getSessionUser,
  getSessionVendor,
} from '@/lib/auth-server';
import {
  getVisibleWorkspaces,
  getUserWorkspaces,
} from '@/lib/workspaces';

export const dynamic = 'force-dynamic';

export default async function DashboardEntryPage({
  searchParams,
}: {
  searchParams?: { denied?: string };
}) {
  const user = await getSessionUser();
  if (user) {
    const vendor = await getSessionVendor();
    if (vendor) redirect('/vendor/home');

    const driver = await getSessionDriver();
    if (driver) {
      if (!driver.distributor) redirect('/distributor/profile');
      redirect(driver.isApproved ? '/distributor/routes' : '/distributor/pending');
    }
  }

  const allWorkspaces = user ? getUserWorkspaces(user) : [];
  const workspaces = getVisibleWorkspaces(allWorkspaces);

  if (user && workspaces.length === 1) {
    redirect(workspaces[0].landing);
  }
  if (user && workspaces.length === 0 && allWorkspaces.length > 0) {
    redirect(allWorkspaces[0].landing);
  }

  return (
    <DashboardEntry
      user={user}
      workspaces={workspaces}
      denied={searchParams?.denied === '1'}
    />
  );
}
