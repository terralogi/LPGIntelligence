'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Flame,
  Home,
} from 'lucide-react';
import type { NavItem } from '@/components/mobile/MobileNav';
import { MobileNav } from '@/components/mobile/MobileNav';
import { ConnectionStrip } from '@/components/pwa/ConnectionStrip';
import { usePwaInstall } from '@/components/pwa/PwaInstallProvider';
import { ServiceWorkerRegister } from '@/components/pwa/ServiceWorkerRegister';
import { cn } from '@/lib/cn';
import { ModeBadge } from '@/components/mode/ModeBadge';
import type { InstallableApp } from '@/lib/pwa-apps';

const APPS: Record<
  InstallableApp,
  { name: string; subtitle: string; home: string }
> = {
  vendor: { name: 'LPGINTEL Vendor', subtitle: 'Gas shop workspace', home: '/vendor/home' },
  distributor: {
    name: 'LPGINTEL Driver',
    subtitle: 'Depot driver workspace',
    home: '/distributor/routes',
  },
};

function removeInstallParam() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('install')) return;
  url.searchParams.delete('install');
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
}

export function PwaShell({
  role,
  nav,
  children,
}: {
  role: InstallableApp;
  nav: NavItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const standalone =
    pathname.startsWith(`/${role}/onboarding`) ||
    pathname.startsWith(`/${role}/signin`) ||
    pathname.startsWith(`/${role}/signup`) ||
    pathname.startsWith(`/${role}/pending`);
  const app = APPS[role];
  const scope: '/vendor/' | '/distributor/' = role === 'vendor' ? '/vendor/' : '/distributor/';
  const { canPrompt, installed, promptInstall } = usePwaInstall(role);
  const [installing, setInstalling] = useState(false);
  const [installError, setInstallError] = useState<string | null>(null);
  const autoInstallStarted = useRef(false);

  async function install() {
    setInstalling(true);
    setInstallError(null);
    const outcome = await promptInstall();
    setInstalling(false);
    if (outcome === 'unavailable') {
      setInstallError('Installation is not available in this browser.');
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('install') !== '1') return;
    if (installed) {
      removeInstallParam();
      return;
    }
    if (!canPrompt || autoInstallStarted.current) return;
    autoInstallStarted.current = true;
    void install().finally(removeInstallParam);
  }, [canPrompt, installed]);

  if (standalone) {
    return (
      <div className="mx-auto min-h-screen w-full max-w-md bg-background">
        <ServiceWorkerRegister scope={scope} />
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <ServiceWorkerRegister scope={scope} />
      <ConnectionStrip />

      <div className="mx-auto flex min-h-screen w-full max-w-md md:max-w-2xl lg:max-w-6xl">
        {/* Desktop / large-tablet navigation rail (removes bottom nav). */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-3 overflow-y-auto border-r border-slate-300 bg-white px-3 py-5 lg:flex">
          <Link href={app.home} className="flex items-center gap-2.5 px-2 py-1">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary-600 text-white">
              <Flame className="h-5 w-5" aria-hidden />
            </span>
            <span className="leading-tight">
              <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                {app.name}
                <ModeBadge />
              </span>
              <span className="block text-[11px] text-slate-500">{app.subtitle}</span>
            </span>
          </Link>

          <nav aria-label="Primary" className="mt-3 flex flex-col gap-0.5">
            {nav.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary-50 text-primary-800 ring-1 ring-inset ring-primary-200'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                  )}
                >
                  <item.icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto space-y-1">
            {installed ? (
              <span className="flex min-h-[40px] items-center gap-2 rounded-lg px-3 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden />
                App installed
              </span>
            ) : (
              <button
                type="button"
                onClick={install}
                disabled={installing}
                className="flex min-h-[40px] w-full items-center gap-2 rounded-lg px-3 text-xs font-semibold text-primary-700 hover:bg-primary-50 disabled:opacity-60"
              >
                <Download className="h-4 w-4" aria-hidden />
                {installing ? 'Installing…' : 'Install app'}
              </button>
            )}
            {installError ? (
              <p className="px-3 text-[11px] leading-snug text-amber-700">{installError}</p>
            ) : null}
            <Link
              href="/platforms"
              className="flex min-h-[40px] items-center gap-2 rounded-lg px-3 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <Home className="h-4 w-4" aria-hidden />
              Switch platform
            </Link>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex justify-end px-4 pt-2 lg:hidden">
            <ModeBadge />
          </div>
          <main className="pb-24 lg:pb-0">{children}</main>
          {/* Bottom navigation for phones and tablets below 1024px. */}
          <div className="lg:hidden">
            <MobileNav items={nav} />
          </div>
        </div>
      </div>
    </div>
  );
}
