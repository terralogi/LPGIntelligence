import { redirect } from 'next/navigation';

import { getSessionUser, getSessionVendor } from '@/lib/auth-server';

export const dynamic = 'force-dynamic';

export default async function VendorIndexPage() {
  const user = await getSessionUser();
  if (!user) redirect('/vendor/signin');

  const vendor = await getSessionVendor();
  redirect(vendor ? '/vendor/home' : '/vendor/onboarding');
}
