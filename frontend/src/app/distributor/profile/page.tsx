'use client';

import { useAppMode } from '@/components/mode/AppModeProvider';
import { DistributorProfileDemo } from './demo';
import { DriverProfileLive } from './live';

export default function DistributorProfilePage() {
  const { mode } = useAppMode();
  return mode === 'live' ? <DriverProfileLive /> : <DistributorProfileDemo />;
}
