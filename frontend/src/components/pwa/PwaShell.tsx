'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronRight,
  Download,
  Flame,
  Home,
} from 'lucide-react';
import type { NavItem } from '@/components/mobile/MobileNav';
import { MobileNav } from '@/components/mobile/MobileNav';
import { ConnectionStrip } from '@/components/pwa/ConnectionStrip';
import { ServiceWorkerRegister } from '@/components/pwa/ServiceWorkerRegister';
import { cn } from '@/lib/cn';

type Role = 'vendor' | 'distributor';

const APPS: Record<Role, { name: string; subtitle: string; home: string }> = {
  vendor: { name: 'LPGINTELLIGENCE Vendor', subtitle: 'Gas shop workspace', home: '/vendor/home' },
  distributor: {
    name: 'LPGINTELLIGENCE Distributor',
    subtitle: 'Driver workspace',
    home: '/distributor/routes',
  },
};

export function PwaShell({
  role,
  nav,
  children,
}: {
  role: Role;
  nav: NavItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const onboarding = pathname.startsWith(`/${role}/onboarding`);
  const app = APPS[role];
  const scope: '/vendor/' | '/distributor/' = role === 'vendor' ? '/vendor/' : '/distributor/';

  if (onboarding) {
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
              <span className="block text-sm font-bold text-slate-900">{app.name}</span>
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
            <Link
              href={`/${role}/install`}
              className="flex min-h-[40px] items-center gap-2 rounded-lg px-3 text-xs font-semibold text-primary-700 hover:bg-primary-50"
            >
              <Download className="h-4 w-4" aria-hidden />
              Install app
              <ChevronRight className="ml-auto h-3.5 w-3.5 text-slate-300" aria-hidden />
            </Link>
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
