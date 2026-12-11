'use client';

import { useAppMode } from '@/components/mode/AppModeProvider';
import { DistributorRoutesDemo } from './demo';
import { DriverTripsLive } from './live';

export default function DistributorRoutesPage() {
  const { mode } = useAppMode();
  return mode === 'live' ? <DriverTripsLive /> : <DistributorRoutesDemo />;
}
