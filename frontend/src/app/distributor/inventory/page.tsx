'use client';

import { useAppMode } from '@/components/mode/AppModeProvider';
import { DistributorInventoryDemo } from './demo';
import { DriverInventoryLive } from './live';

export default function DistributorInventoryPage() {
  const { mode } = useAppMode();
  return mode === 'live' ? <DriverInventoryLive /> : <DistributorInventoryDemo />;
}
