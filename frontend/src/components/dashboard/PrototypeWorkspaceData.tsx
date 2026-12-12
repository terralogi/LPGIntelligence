'use client';

import { useMemo, type ReactNode } from 'react';

import { PortalDataValueProvider } from '@/lib/data/DataProvider';
import { getDemoProvider } from '@/lib/data/demo-provider';

/**
 * Internal admin/EPRA workspaces still use prototype fixtures in live mode.
 * Scope that data to the workspace so the rest of the portal stays live.
 */
export function PrototypeWorkspaceData({ children }: { children: ReactNode }) {
  const value = useMemo(() => getDemoProvider(), []);
  return (
    <PortalDataValueProvider value={value}>{children}</PortalDataValueProvider>
  );
}
