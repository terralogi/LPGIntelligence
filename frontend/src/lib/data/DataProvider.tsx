'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useAppMode } from '@/components/mode/AppModeProvider';
import { getDemoProvider } from './demo-provider';
import { getLiveProvider } from './live-provider';
import type { PortalDataProvider } from './provider-types';

const DataContext = createContext<PortalDataProvider | null>(null);

export function PortalDataProvider({ children }: { children: ReactNode }) {
  const { mode } = useAppMode();
  const value = useMemo(
    () => (mode === 'demo' ? getDemoProvider() : getLiveProvider()),
    [mode],
  );
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

/**
 * Supply an explicit dataset to a subtree.
 *
 * Used by live role experiences (for example the vendor PWA) to overlay
 * GraphQL-derived data on top of the root demo/live provider without
 * changing every screen.
 */
export function PortalDataValueProvider({
  value,
  children,
}: {
  value: PortalDataProvider;
  children: ReactNode;
}) {
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function usePortalData(): PortalDataProvider {
  const value = useContext(DataContext);
  if (!value) throw new Error('usePortalData must be used inside PortalDataProvider');
  return value;
}
