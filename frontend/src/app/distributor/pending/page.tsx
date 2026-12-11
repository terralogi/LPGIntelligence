import { redirect } from 'next/navigation';

import { getSessionDriver, getSessionUser } from '@/lib/auth-server';
import { DistributorPendingView } from './pending-view';

export const dynamic = 'force-dynamic';

export default async function DistributorPendingPage() {
  const user = await getSessionUser();
  if (user) {
    const driver = await getSessionDriver();
    if (!driver) redirect('/distributor/onboarding');
    if (!driver.distributor) redirect('/distributor/profile');
    if (driver.isApproved) redirect('/distributor/routes');
  }

  return <DistributorPendingView />;
}
