'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { AppMode } from '@/lib/app-mode';
import { clearDemoStorage } from '@/lib/demo-storage';

type ModeContextValue = {
  mode: AppMode;
  isDemo: boolean;
  resetting: boolean;
  resetOpen: boolean;
  resetDemo: () => void;
  confirmResetDemo: () => Promise<void>;
  cancelResetDemo: () => void;
  exitDemo: () => Promise<void>;
};

const ModeContext = createContext<ModeContextValue | null>(null);

export function AppModeProvider({
  mode,
  children,
}: {
  mode: AppMode;
  children: ReactNode;
}) {
  const [resetting, setResetting] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.appMode = mode;
    if (mode !== 'live') return;

    // Live routes must not be controlled by a demo worker or demo cache.
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) =>
          Promise.all(registrations.map((registration) => registration.unregister())),
        )
        .catch(() => undefined);
    }
    if ('caches' in window) {
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((key) => key.startsWith('lpgintelligence-demo-'))
              .map((key) => caches.delete(key)),
          ),
        )
        .catch(() => undefined);
    }
  }, [mode]);

  const resetDemo = useCallback(() => {
    setResetOpen(true);
  }, []);

  const cancelResetDemo = useCallback(() => {
    if (!resetting) setResetOpen(false);
  }, [resetting]);

  const confirmResetDemo = useCallback(async () => {
    setResetting(true);
    clearDemoStorage();
    if ('caches' in window) {
      await caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((key) => key.startsWith('lpgintelligence-demo-'))
              .map((key) => caches.delete(key)),
          ),
        )
        .catch(() => undefined);
    }
    window.location.reload();
  }, []);

  const exitDemo = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    window.location.assign('/dashboard');
  }, []);

  return (
    <ModeContext.Provider
      value={{
        mode,
        isDemo: mode === 'demo',
        resetting,
        resetOpen,
        resetDemo,
        confirmResetDemo,
        cancelResetDemo,
        exitDemo,
      }}
    >
      {children}
    </ModeContext.Provider>
  );
}

export function useAppMode(): ModeContextValue {
  const value = useContext(ModeContext);
  if (!value) throw new Error('useAppMode must be used inside AppModeProvider');
  return value;
}
