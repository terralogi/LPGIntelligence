import { redirect } from 'next/navigation';

import { getSessionUser, getSessionVendor } from '@/lib/auth-server';
import { VendorOnboardingForm } from './onboarding-form';

export const dynamic = 'force-dynamic';

export default async function VendorOnboardingPage() {
  const user = await getSessionUser();
  if (user) {
    const vendor = await getSessionVendor();
    if (vendor) redirect('/vendor/home');
  }

  return <VendorOnboardingForm signedIn={Boolean(user)} />;
}
