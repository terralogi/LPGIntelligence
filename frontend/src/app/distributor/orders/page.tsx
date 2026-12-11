'use client';

import { useAppMode } from '@/components/mode/AppModeProvider';
import { DistributorOrdersDemo } from './demo';
import { DriverMovementsLive } from './live';

export default function DistributorOrdersPage() {
  const { mode } = useAppMode();
  return mode === 'live' ? <DriverMovementsLive /> : <DistributorOrdersDemo />;
}
