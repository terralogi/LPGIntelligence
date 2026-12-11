import { redirect } from 'next/navigation';

import { getSessionDriver, getSessionUser } from '@/lib/auth-server';
import { DistributorOnboardingForm } from './onboarding-form';

export const dynamic = 'force-dynamic';

export default async function DistributorOnboardingPage() {
  const user = await getSessionUser();
  if (user) {
    const driver = await getSessionDriver();
    if (driver) {
      if (!driver.distributor) redirect('/distributor/profile');
      redirect(
        driver.isApproved ? '/distributor/routes' : '/distributor/pending',
      );
    }
  }

  return <DistributorOnboardingForm signedIn={Boolean(user)} />;
}
