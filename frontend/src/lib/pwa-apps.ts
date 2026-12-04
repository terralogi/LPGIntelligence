export type InstallableApp = 'vendor' | 'distributor';

export const PWA_APPS: Record<
  InstallableApp,
  {
    name: string;
    shortName: string;
    description: string;
    icon: string;
    home: string;
    guide: string;
    manifest: string;
    scope: '/vendor/' | '/distributor/';
  }
> = {
  vendor: {
    name: 'LPGINTELLIGENCE Vendor',
    shortName: 'Vendor app',
    description: 'Order stock, track deliveries and manage cylinders from your home screen.',
    icon: '/icons/vendor-192.png',
    home: '/vendor/home',
    guide: '/vendor/install',
    manifest: '/vendor/manifest.webmanifest',
    scope: '/vendor/',
  },
  distributor: {
    name: 'LPGINTELLIGENCE Distributor',
    shortName: 'Distributor app',
    description: 'Work assigned routes, record deliveries and reconcile truck stock offline.',
    icon: '/icons/distributor-192.png',
    home: '/distributor/routes',
    guide: '/distributor/install',
    manifest: '/distributor/manifest.webmanifest',
    scope: '/distributor/',
  },
};

const INSTALLED_EVENT = 'lpgintel:pwa-installed-changed';
const INSTALLED_KEY_PREFIX = 'lpgintel.pwa.installed.';

export function appFromPathname(pathname: string): InstallableApp | null {
  if (pathname === '/vendor' || pathname.startsWith('/vendor/')) return 'vendor';
  if (pathname === '/distributor' || pathname.startsWith('/distributor/')) {
    return 'distributor';
  }
  return null;
}

function installedKey(app: InstallableApp) {
  return `${INSTALLED_KEY_PREFIX}${app}`;
}

function notifyInstalledChanged() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(INSTALLED_EVENT));
}

export function markAppInstalled(app: InstallableApp) {
  if (typeof window === 'undefined') return;
  try {
    if (window.localStorage.getItem(installedKey(app)) === '1') return;
    window.localStorage.setItem(installedKey(app), '1');
    notifyInstalledChanged();
  } catch {
    // Ignore storage failures in private mode.
  }
}

export function clearAppInstalled(app: InstallableApp) {
  if (typeof window === 'undefined') return;
  try {
    if (window.localStorage.getItem(installedKey(app)) === null) return;
    window.localStorage.removeItem(installedKey(app));
    notifyInstalledChanged();
  } catch {
    // Ignore storage failures in private mode.
  }
}

export function isAppMarkedInstalled(app: InstallableApp): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(installedKey(app)) === '1';
  } catch {
    return false;
  }
}

export function subscribeToInstalledApps(listener: () => void) {
  if (typeof window === 'undefined') return () => undefined;
  const onStorage = (event: StorageEvent) => {
    if (event.key?.startsWith(INSTALLED_KEY_PREFIX)) listener();
  };
  window.addEventListener(INSTALLED_EVENT, listener);
  window.addEventListener('storage', onStorage);
  window.addEventListener('pageshow', listener);
  window.addEventListener('focus', listener);
  return () => {
    window.removeEventListener(INSTALLED_EVENT, listener);
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('pageshow', listener);
    window.removeEventListener('focus', listener);
  };
}
