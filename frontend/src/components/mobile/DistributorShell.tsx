'use client';

import { Boxes, ClipboardList, Route as RouteIcon, User } from 'lucide-react';
import { PwaShell } from '@/components/pwa/PwaShell';

const NAV = [
  { href: '/distributor/routes', label: 'Routes', icon: RouteIcon },
  { href: '/distributor/orders', label: 'Orders', icon: ClipboardList },
  { href: '/distributor/inventory', label: 'Inventory', icon: Boxes },
  { href: '/distributor/profile', label: 'Profile', icon: User },
];

export function DistributorShell({ children }: { children: React.ReactNode }) {
  return (
    <PwaShell role="distributor" nav={NAV}>
      {children}
    </PwaShell>
  );
}
