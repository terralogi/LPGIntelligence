'use client';

import { useEffect, useSyncExternalStore, type ReactNode } from 'react';

export type InstallPlatform = 'ios' | 'android' | 'desktop' | 'unknown';
export type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

type InstallSnapshot = {
  canPrompt: boolean;
  installed: boolean;
  platform: InstallPlatform;
};

type InstallStore = {
  initialized: boolean;
  deferred: BeforeInstallPromptEvent | null;
  installed: boolean;
  platform: InstallPlatform;
  snapshot: InstallSnapshot;
  listeners: Set<() => void>;
};

type PwaWindow = Window & {
  __lpgPwaInstall?: InstallStore;
  __lpgDeferredInstallPrompt?: BeforeInstallPromptEvent;
};

const DEFAULT_SNAPSHOT: InstallSnapshot = {
  canPrompt: false,
  installed: false,
  platform: 'unknown',
};

/**
 * State lives on `window`, not React context. This keeps the install prompt
 * working even when the provider module is split across route chunks.
 */
function getStore(): InstallStore {
  if (typeof window === 'undefined') {
    return {
      initialized: true,
      deferred: null,
      installed: false,
      platform: 'unknown',
      snapshot: DEFAULT_SNAPSHOT,
      listeners: new Set(),
    };
  }
  const pwaWindow = window as PwaWindow;
  if (!pwaWindow.__lpgPwaInstall) {
    pwaWindow.__lpgPwaInstall = {
      initialized: false,
      deferred: null,
      installed: false,
      platform: 'unknown',
      snapshot: DEFAULT_SNAPSHOT,
      listeners: new Set(),
    };
  }
  return pwaWindow.__lpgPwaInstall;
}

function detectPlatform(): InstallPlatform {
  const ua = navigator.userAgent;
  const isIOS =
    /iphone|ipad|ipod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS) return 'ios';
  if (/android/i.test(ua)) return 'android';
  return 'desktop';
}

function detectStandalone(): boolean {
  const displayStandalone = window.matchMedia?.('(display-mode: standalone)').matches;
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return Boolean(displayStandalone || iosStandalone);
}

function emit(store: InstallStore) {
  store.snapshot = {
    canPrompt: Boolean(store.deferred),
    installed: store.installed,
    platform: store.platform,
  };
  store.listeners.forEach((listener) => listener());
}

function ensureInitialized() {
  if (typeof window === 'undefined') return;
  const store = getStore();
  if (store.initialized) return;
  store.initialized = true;
  store.platform = detectPlatform();
  store.installed = detectStandalone();

  const pwaWindow = window as PwaWindow;
  if (pwaWindow.__lpgDeferredInstallPrompt) {
    store.deferred = pwaWindow.__lpgDeferredInstallPrompt;
    delete pwaWindow.__lpgDeferredInstallPrompt;
  }

  emit(store);

  const onBeforeInstall = (event: Event) => {
    event.preventDefault();
    store.deferred = event as BeforeInstallPromptEvent;
    emit(store);
  };
  const onInstalled = () => {
    store.installed = true;
    store.deferred = null;
    emit(store);
  };

  window.addEventListener('beforeinstallprompt', onBeforeInstall);
  window.addEventListener('appinstalled', onInstalled);
}

function subscribe(listener: () => void) {
  const store = getStore();
  store.listeners.add(listener);
  ensureInitialized();
  return () => {
    store.listeners.delete(listener);
  };
}

function getSnapshot(): InstallSnapshot {
  return getStore().snapshot;
}

function getServerSnapshot(): InstallSnapshot {
  return DEFAULT_SNAPSHOT;
}

export async function promptPwaInstall(): Promise<InstallOutcome> {
  const store = getStore();
  if (!store.deferred) return 'unavailable';
  await store.deferred.prompt();
  const choice = await store.deferred.userChoice;
  store.deferred = null;
  if (choice.outcome === 'accepted') store.installed = true;
  emit(store);
  return choice.outcome;
}

export function PwaInstallProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    ensureInitialized();
  }, []);
  return <>{children}</>;
}

export function usePwaInstall(): InstallSnapshot & {
  promptInstall: () => Promise<InstallOutcome>;
} {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  useEffect(() => {
    ensureInitialized();
  }, []);
  return { ...snapshot, promptInstall: promptPwaInstall };
}
