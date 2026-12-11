'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Bell,
  Building2,
  ChevronDown,
  Flame,
  LogOut,
  Menu,
  Search,
  ShieldAlert,
  UsersRound,
  X,
} from 'lucide-react';
import type { AuthUser } from '@/lib/auth';
import { ModeBadge } from '@/components/mode/ModeBadge';
import { useAppMode } from '@/components/mode/AppModeProvider';
import {
  getVisibleWorkspaces,
  roleFromPathname,
  type Workspace,
} from '@/lib/workspaces';
import { cn } from '@/lib/cn';

export function DashboardShell({
  user,
  workspaces,
  children,
}: {
  user: AuthUser;
  workspaces: Workspace[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const activeRole = roleFromPathname(pathname);
  const activeWorkspace = workspaces.find((item) => item.id === activeRole) ?? null;
  const visibleWorkspaces = getVisibleWorkspaces(workspaces);
  const activeWorkspaceIsVisible =
    activeWorkspace !== null &&
    visibleWorkspaces.some((workspace) => workspace.id === activeWorkspace.id);
  const canSwitchWorkspace =
    visibleWorkspaces.length > 1 ||
    (visibleWorkspaces.length > 0 && !activeWorkspaceIsVisible);
  const [activeNav, setActiveNav] = useState('Overview');
  const { isDemo } = useAppMode();

  useEffect(() => {
    setActiveNav(activeWorkspace?.nav[0]?.label ?? 'Overview');
  }, [activeWorkspace?.id]);

  async function switchUser() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    window.location.assign('/dashboard');
  }

  async function switchDemoUser() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    window.location.assign('/demo');
  }

  if (!activeWorkspace) {
    return (
      <AccessDenied
        user={user}
        workspaces={workspaces}
        onSwitchUser={switchUser}
      />
    );
  }

  const nav = (
    <>
      <Link href={activeWorkspace.landing} className="flex items-center gap-2.5 px-2 py-1">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary-600 text-white">
          <Flame className="h-5 w-5" aria-hidden />
        </span>
        <span className="leading-tight">
          <span className="block text-sm font-bold text-slate-900">LPGINTEL</span>
          <span className="block text-[11px] text-slate-500">Kenya operations</span>
        </span>
      </Link>

      <div className="mt-3 rounded-lg bg-slate-50 p-3 ring-1 ring-inset ring-slate-200">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Your workspace
        </p>
        <div className="mt-0.5 flex items-center gap-1.5">
          <p className="text-sm font-semibold text-slate-900">{activeWorkspace.title}</p>
          <ModeBadge />
        </div>
        <p className="text-[11px] text-slate-500">{activeWorkspace.organization}</p>
        <span className="mt-1.5 inline-flex rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-inset ring-slate-300">
          {activeWorkspace.scope}
        </span>
      </div>

      <nav aria-label="Workspace navigation" className="mt-3 flex flex-col gap-0.5">
        {activeWorkspace.nav.map((item) => {
          const active = activeNav === item.label;
          return (
            <Link
              key={item.slug}
              href={`${activeWorkspace.landing}#${item.slug}`}
              onClick={() => {
                setActiveNav(item.label);
                setOpen(false);
              }}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-[40px] items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors',
                active
                  ? 'bg-primary-50 text-primary-800 ring-1 ring-inset ring-primary-200'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  active ? 'bg-primary-600' : 'bg-slate-300',
                )}
                aria-hidden
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-1">
        <Link
          href="/platforms"
          className="flex min-h-[40px] items-center gap-2 rounded-lg px-3 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <Building2 className="h-4 w-4" aria-hidden />
          All platforms
        </Link>
        {isDemo ? (
          <button
            type="button"
            onClick={() => void switchDemoUser()}
            className="flex min-h-[40px] w-full items-center gap-2 rounded-lg px-3 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <UsersRound className="h-4 w-4" aria-hidden />
            Switch demo user
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => void switchUser()}
          className="flex min-h-[40px] w-full items-center gap-2 rounded-lg px-3 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <LogOut className="h-4 w-4" aria-hidden />
          Sign out
        </button>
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
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-3 overflow-y-auto border-r border-slate-300 bg-white px-3 py-5 lg:flex">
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
          <header className="sticky top-0 z-30 border-b border-slate-300 bg-white/90 backdrop-blur">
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
                <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-slate-900">
                  <span className="truncate">
                    {activeWorkspace.title} · {activeWorkspace.organization}
                  </span>
                  <ModeBadge />
                </p>
              </div>

              <div className="ml-auto flex items-center gap-2">
                <label className="relative hidden md:block">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                  <input
                    type="search"
                    placeholder="Search within workspace…"
                    aria-label="Search"
                    className="min-h-[40px] w-56 rounded-lg border border-slate-300 bg-slate-50 pl-9 pr-3 text-sm outline-none placeholder:text-slate-400 focus:border-primary-500 focus:bg-white"
                  />
                </label>

                {activeWorkspaceIsVisible && visibleWorkspaces.length > 1 ? (
                  <div className="hidden items-center gap-2 rounded-lg border border-slate-300 px-2.5 py-1.5 sm:flex">
                    <Building2 className="h-4 w-4 text-slate-400" aria-hidden />
                    <select
                      aria-label="Switch authorized workspace"
                      value={activeWorkspace.id}
                      onChange={(event) => {
                        const target = visibleWorkspaces.find(
                          (item) => item.id === event.target.value,
                        );
                        if (target) router.push(target.landing);
                      }}
                      className="bg-transparent text-xs font-medium text-slate-700 outline-none"
                    >
                      {visibleWorkspaces.map((workspace) => (
                        <option key={workspace.id} value={workspace.id}>
                          {workspace.title} · {workspace.organization}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden />
                  </div>
                ) : (
                  <span className="hidden items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 sm:inline-flex">
                    <Building2 className="h-4 w-4 text-slate-400" aria-hidden />
                    {activeWorkspace.organization}
                  </span>
                )}

                <button
                  type="button"
                  aria-label="Notifications"
                  className="relative grid h-10 w-10 place-items-center rounded-lg text-slate-600 hover:bg-slate-100"
                >
                  <Bell className="h-5 w-5" aria-hidden />
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent-500 ring-2 ring-white" aria-hidden />
                </button>

                <details className="relative">
                  <summary className="flex min-h-[40px] cursor-pointer list-none items-center gap-2 rounded-lg border border-slate-300 px-1.5 pr-2 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                    <span className="grid h-7 w-7 place-items-center rounded-md bg-primary-600 text-xs font-bold text-white">
                      {user.initials}
                    </span>
                    <span className="hidden text-left sm:block">
                      <span className="block text-xs font-semibold text-slate-800">{user.name}</span>
                      <span className="block text-[10px] text-slate-500">{user.roleLabel}</span>
                    </span>
                    <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" aria-hidden />
                  </summary>
                  <div className="absolute right-0 mt-1 w-60 rounded-lg border border-slate-300 bg-white p-1 shadow-float">
                    <div className="px-2 py-1.5">
                      <p className="text-xs font-semibold text-slate-800">{user.name}</p>
                      <p className="truncate text-[11px] text-slate-500">{user.email}</p>
                    </div>
                    <div className="my-1 border-t border-slate-100" />
                    {canSwitchWorkspace ? (
                      <button
                        type="button"
                        onClick={() => router.push('/dashboard')}
                        className="flex min-h-[36px] w-full items-center gap-2 rounded-md px-2 text-xs text-slate-700 hover:bg-slate-100"
                      >
                        <Building2 className="h-3.5 w-3.5" aria-hidden />
                        Switch workspace
                      </button>
                    ) : null}
                    {isDemo ? (
                      <button
                        type="button"
                        onClick={() => void switchDemoUser()}
                        className="flex min-h-[36px] w-full items-center gap-2 rounded-md px-2 text-xs text-slate-700 hover:bg-slate-100"
                      >
                        <UsersRound className="h-3.5 w-3.5" aria-hidden />
                        Switch demo user
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void switchUser()}
                      className="flex min-h-[36px] w-full items-center gap-2 rounded-md px-2 text-xs text-slate-700 hover:bg-slate-100"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden />
                      Sign out
                    </button>
                  </div>
                </details>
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

function AccessDenied({
  user,
  workspaces,
  onSwitchUser,
}: {
  user: AuthUser;
  workspaces: Workspace[];
  onSwitchUser: () => void;
}) {
  const visibleWorkspaces = getVisibleWorkspaces(workspaces);
  const listedWorkspaces =
    visibleWorkspaces.length > 0 ? visibleWorkspaces : workspaces;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-slate-300 bg-white">
        <div className="mx-auto flex min-h-[64px] max-w-3xl items-center gap-2.5 px-4">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary-600 text-white">
            <Flame className="h-5 w-5" aria-hidden />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-bold text-slate-900">LPGINTEL</span>
            <span className="block text-[11px] text-slate-500">Kenya operations</span>
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-xl border border-slate-300 bg-white p-6 text-center shadow-card">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-rose-50 text-rose-600">
            <ShieldAlert className="h-6 w-6" aria-hidden />
          </span>
          <h1 className="mt-3 text-lg font-bold text-slate-900">Workspace access denied</h1>
          <p className="mt-1 text-sm text-slate-500">
            You are signed in as {user.name} ({user.roleLabel}). This workspace is not part of
            your authorized memberships.
          </p>
          <div className="mt-4 space-y-1.5">
            {listedWorkspaces.map((workspace) => (
              <Link
                key={workspace.id}
                href={workspace.landing}
                className="flex min-h-[44px] items-center justify-between rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <span>{workspace.title}</span>
                <span className="text-[11px] text-slate-500">{workspace.organization}</span>
              </Link>
            ))}
          </div>
          <button
            type="button"
            onClick={onSwitchUser}
            className="mt-4 min-h-[44px] w-full rounded-lg bg-primary-600 text-sm font-semibold text-white hover:bg-primary-700"
          >
            Sign in with a different account
          </button>
        </div>
      </main>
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
