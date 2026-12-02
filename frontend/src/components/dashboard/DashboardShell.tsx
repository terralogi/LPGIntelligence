'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  Bell,
  Building2,
  ChevronDown,
  Factory,
  Flame,
  Home,
  LayoutDashboard,
  Menu,
  Navigation,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import { cn } from '@/lib/cn';

const WORKSPACES = [
  { href: '/dashboard/brand-manager', label: 'Brand Manager', icon: Tag },
  { href: '/dashboard/distributor-manager', label: 'Distributor Manager', icon: Truck },
  { href: '/dashboard/plant-operator', label: 'Plant Operator', icon: Factory },
  { href: '/dashboard/epra-regulator', label: 'EPRA Regulator', icon: ShieldCheck },
  { href: '/dashboard/admin', label: 'Admin Panel', icon: Settings },
];

const PLATFORMS = [
  { href: '/vendor/home', label: 'Vendor app', icon: Smartphone },
  { href: '/distributor/routes', label: 'Driver app', icon: Navigation },
  { href: '/', label: 'Platform selector', icon: Home },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const current =
    [...WORKSPACES, ...PLATFORMS].find((item) => pathname.startsWith(item.href))?.label ??
    'Dashboard';

  const nav = (
    <>
      <Link href="/dashboard/brand-manager" className="flex items-center gap-2.5 px-2 py-1">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary-600 text-white">
          <Flame className="h-5 w-5" aria-hidden />
        </span>
        <span className="leading-tight">
          <span className="block text-sm font-bold text-slate-900">LPGINTELLIGENCE</span>
          <span className="block text-[11px] text-slate-500">Kenya operations</span>
        </span>
      </Link>

      <nav aria-label="Workspaces" className="mt-4 flex flex-col gap-0.5">
        <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Workspaces · preview switcher
        </p>
        {WORKSPACES.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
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

      <nav aria-label="Platforms" className="mt-4 flex flex-col gap-0.5">
        <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Platforms
        </p>
        {PLATFORMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className="flex min-h-[40px] items-center gap-3 rounded-lg px-3 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <item.icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="mt-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-500 ring-1 ring-inset ring-slate-200">
        <p className="font-semibold text-slate-700">EPRA reporting window</p>
        <p className="mt-0.5">November returns submitted. Next due 5 Jan 2027.</p>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:shadow-card"
      >
        Skip to content
      </a>

      <div className="mx-auto flex min-h-screen max-w-[1500px]">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-3 overflow-y-auto border-r border-slate-200 bg-white px-3 py-5 lg:flex">
          {nav}
        </aside>

        {open ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-slate-900/40"
              onClick={() => setOpen(false)}
              aria-hidden
            />
            <aside className="absolute left-0 top-0 flex h-full w-72 flex-col gap-3 overflow-y-auto bg-white px-3 py-5 shadow-float">
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close navigation"
                className="absolute right-2 top-3 grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
              {nav}
            </aside>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
            <div className="flex min-h-[64px] items-center gap-2 px-4 sm:px-6">
              <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Open navigation"
                className="grid h-10 w-10 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden />
              </button>
              <div className="hidden min-w-0 sm:block">
                <p className="text-[11px] text-slate-400">Workspace</p>
                <p className="truncate text-sm font-semibold text-slate-900">{current}</p>
              </div>

              <div className="ml-auto flex items-center gap-2">
                <label className="relative hidden md:block">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                  <input
                    type="search"
                    placeholder="Search orders, vendors, cylinders…"
                    aria-label="Search"
                    className="min-h-[40px] w-64 rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none placeholder:text-slate-400 focus:border-primary-500 focus:bg-white"
                  />
                </label>

                <div className="hidden items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 sm:flex">
                  <Building2 className="h-4 w-4 text-slate-400" aria-hidden />
                  <select
                    aria-label="Switch organization"
                    defaultValue="lpg"
                    className="bg-transparent text-xs font-medium text-slate-700 outline-none"
                  >
                    <option value="lpg">LPGINTELLIGENCE Kenya</option>
                    <option value="total">Total Energies</option>
                    <option value="nairobi">Nairobi Central Depot</option>
                  </select>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden />
                </div>

                <button
                  type="button"
                  aria-label="Notifications"
                  className="relative grid h-10 w-10 place-items-center rounded-lg text-slate-600 hover:bg-slate-100"
                >
                  <Bell className="h-5 w-5" aria-hidden />
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent-500 ring-2 ring-white" aria-hidden />
                </button>

                <button
                  type="button"
                  className="flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 px-1.5 pr-2 hover:bg-slate-50"
                  aria-label="Account menu"
                >
                  <span className="grid h-7 w-7 place-items-center rounded-md bg-primary-600 text-xs font-bold text-white">
                    AM
                  </span>
                  <span className="hidden text-left sm:block">
                    <span className="block text-xs font-semibold text-slate-800">Amina M.</span>
                    <span className="block text-[10px] text-slate-500">Admin</span>
                  </span>
                  <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" aria-hidden />
                </button>
              </div>
            </div>
          </header>

          <main id="main" className="min-w-0 flex-1 px-4 py-5 sm:px-6">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

export function PageHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{title}</h1>
        {subtitle ? <p className="mt-1 max-w-3xl text-sm text-slate-500">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
