import { redirect } from 'next/navigation';

import { getSessionUser } from '@/lib/auth-server';

export const dynamic = 'force-dynamic';

export default async function VendorIndexPage() {
  const user = await getSessionUser();
  redirect(user ? '/vendor/home' : '/vendor/onboarding');
}
