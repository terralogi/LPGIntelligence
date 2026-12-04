'use client';

import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import {
  appFromPathname,
  clearAppInstalled,
  isAppMarkedInstalled,
  markAppInstalled,
  subscribeToInstalledApps,
  type InstallableApp,
} from '@/lib/pwa-apps';

export type InstallPlatform = 'ios' | 'android' | 'desktop' | 'unknown';
export type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

type RelatedApp = { platform?: string };

type RelatedAppsNavigator = Navigator & {
  getInstalledRelatedApps?: () => Promise<RelatedApp[]>;
};

const INSTALLED_DISPLAY_MODES = [
  'standalone',
  'minimal-ui',
  'fullscreen',
  'window-controls-overlay',
] as const;

type InstallSnapshot = {
  canPrompt: boolean;
  installed: boolean;
  platform: InstallPlatform;
};

type InstallStore = {
  initialized: boolean;
  app: InstallableApp | null;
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
      app: null,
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
      app: null,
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
  const displayMode = INSTALLED_DISPLAY_MODES.some(
    (mode) => window.matchMedia?.(`(display-mode: ${mode})`).matches,
  );
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return Boolean(displayMode || iosStandalone);
}

async function detectRelatedAppInstalled(): Promise<boolean | null> {
  const relatedAppsNavigator = navigator as RelatedAppsNavigator;
  if (!relatedAppsNavigator.getInstalledRelatedApps) return null;
  try {
    const apps = await relatedAppsNavigator.getInstalledRelatedApps();
    return apps.some((app) => app.platform === 'webapp');
  } catch {
    // The API throws in iframes and is unavailable in some browsers.
    return null;
  }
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
  store.app = appFromPathname(window.location.pathname);
  store.platform = detectPlatform();
  const standalone = detectStandalone();
  store.installed =
    standalone || (store.app ? isAppMarkedInstalled(store.app) : false);
  if (standalone && store.app) markAppInstalled(store.app);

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
    if (store.app) markAppInstalled(store.app);
    emit(store);
  };

  window.addEventListener('beforeinstallprompt', onBeforeInstall);
  window.addEventListener('appinstalled', onInstalled);

  // Installed apps opened in a normal browser tab are only visible through
  // getInstalledRelatedApps(), which relies on the manifest self-entry.
  void detectRelatedAppInstalled().then((installed) => {
    if (!store.app) return;
    if (installed) {
      markAppInstalled(store.app);
      if (!store.installed) {
        store.installed = true;
        emit(store);
      }
      return;
    }
    // A definitive "not installed" means any cached marker is stale.
    if (installed === false && !standalone) {
      clearAppInstalled(store.app);
      if (store.installed) {
        store.installed = false;
        emit(store);
      }
    }
  });

  // Catch launches or window changes that move into an installed display mode.
  for (const mode of INSTALLED_DISPLAY_MODES) {
    const query = window.matchMedia?.(`(display-mode: ${mode})`);
    query?.addEventListener?.('change', (event) => {
      if (event.matches && !store.installed) {
        store.installed = true;
        if (store.app) markAppInstalled(store.app);
        emit(store);
      }
    });
  }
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
  if (choice.outcome === 'accepted') {
    store.installed = true;
    if (store.app) markAppInstalled(store.app);
  }
  emit(store);
  return choice.outcome;
}

export function PwaInstallProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    ensureInitialized();
  }, []);
  return <>{children}</>;
}

export function usePwaInstall(app: InstallableApp): InstallSnapshot & {
  promptInstall: () => Promise<InstallOutcome>;
} {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  useEffect(() => {
    ensureInitialized();
    // Install prompts and installed state belong to the document's manifest.
    // Reload when client-side navigation crosses into a different app.
    if (getStore().app !== app) {
      window.location.reload();
    }
  }, [app]);
  return { ...snapshot, promptInstall: promptPwaInstall };
}

export function useInstalledApp(app: InstallableApp): boolean {
  return useSyncExternalStore(
    subscribeToInstalledApps,
    () => isAppMarkedInstalled(app),
    () => false,
  );
}
