'use client';

import { Boxes, ClipboardList, Home, User } from 'lucide-react';
import { PwaShell } from '@/components/pwa/PwaShell';

const NAV = [
  { href: '/vendor/home', label: 'Home', icon: Home, exact: true },
  { href: '/vendor/orders', label: 'Orders', icon: ClipboardList },
  { href: '/vendor/inventory', label: 'Inventory', icon: Boxes },
  { href: '/vendor/profile', label: 'Profile', icon: User },
];

export function VendorShell({ children }: { children: React.ReactNode }) {
  return (
    <PwaShell role="vendor" nav={NAV}>
      {children}
    </PwaShell>
  );
}
