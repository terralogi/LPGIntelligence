'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  Flame,
  LogIn,
  ShieldAlert,
  UserRound,
} from 'lucide-react';
import { clearDemoUser, setDemoUser } from '@/lib/demo-cookie';
import type { DemoUser, Workspace } from '@/lib/workspaces';

export function DashboardEntry({
  users,
  user,
  workspaces,
  denied,
}: {
  users: DemoUser[];
  user: DemoUser | null;
  workspaces: Workspace[];
  denied: boolean;
}) {
  function continueAs(candidate: DemoUser) {
    setDemoUser(candidate.id);
    window.location.assign('/dashboard');
  }

  function switchUser() {
    clearDemoUser();
    window.location.assign('/dashboard');
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-slate-300 bg-white">
        <div className="mx-auto flex min-h-[68px] max-w-4xl items-center gap-3 px-4 sm:px-6">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary-600 text-white shadow-card">
            <Flame className="h-5 w-5" aria-hidden />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold tracking-tight text-slate-900">LPGINTELLIGENCE</p>
            <p className="text-[11px] text-slate-500">Web portal · Kenya</p>
          </div>
          <Link href="/platforms" className="ml-auto text-xs font-medium text-slate-500 hover:text-slate-800">
            All platforms
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        {denied ? (
          <div role="alert" className="mb-6 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <p>
              You do not have access to that workspace. Choose one of your authorized
              workspaces below.
            </p>
          </div>
        ) : null}

        {user ? (
          <section>
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-300 bg-white p-4 shadow-card">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary-600 text-sm font-bold text-white">
                {user.initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-slate-500">Signed in as</p>
                <p className="text-base font-bold text-slate-900">{user.name}</p>
                <p className="truncate text-xs text-slate-500">
                  {user.roleLabel} · {user.organization}
                </p>
              </div>
              <button
                type="button"
                onClick={switchUser}
                className="min-h-[40px] rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Use a different user
              </button>
            </div>

            <h1 className="mt-8 text-2xl font-extrabold tracking-tight text-slate-900">
              Choose your workspace
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              You have access to {workspaces.length} workspace
              {workspaces.length === 1 ? '' : 's'}. Each one opens its own navigation and data
              scope.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {workspaces.map((workspace) => (
                <Link
                  key={workspace.id}
                  href={workspace.landing}
                  className="group flex flex-col rounded-xl border border-slate-300 bg-white p-4 shadow-card transition-colors hover:border-primary-400 hover:bg-primary-50/30"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary-50 text-primary-700">
                      <Building2 className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="rounded-full bg-slate-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 ring-1 ring-inset ring-slate-300">
                      {workspace.scope}
                    </span>
                  </div>
                  <h2 className="mt-3 text-base font-bold text-slate-900 group-hover:text-primary-700">
                    {workspace.title}
                  </h2>
                  <p className="text-xs font-medium text-slate-600">{workspace.organization}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {workspace.description}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary-700">
                    Open workspace
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </span>
                </Link>
              ))}
            </div>

            {workspaces.length === 0 ? (
              <p className="mt-4 rounded-lg border border-slate-300 bg-white p-4 text-sm text-slate-500">
                No workspaces are assigned to this account. Contact a platform administrator.
              </p>
            ) : null}
          </section>
        ) : (
          <section>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden />
              Demo only · no real authentication
            </p>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
              Sign in to the web portal
            </h1>
            <p className="mt-1 max-w-xl text-sm text-slate-500">
              Pick a demo identity to enter its authorized workspace. Users with one membership
              go straight in; multi-workspace users choose after signing in.
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {users.map((candidate) => (
                <div
                  key={candidate.id}
                  className="flex flex-col rounded-xl border border-slate-300 bg-white p-4 shadow-card"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary-600 text-xs font-bold text-white">
                      {candidate.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-900">{candidate.name}</p>
                      <p className="truncate text-[11px] text-slate-500">
                        {candidate.roleLabel} · {candidate.organization}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {candidate.memberships.map((role) => (
                      <span
                        key={role}
                        className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-inset ring-slate-300"
                      >
                        <UserRound className="h-2.5 w-2.5" aria-hidden />
                        {role.replace(/-/g, ' ')}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => continueAs(candidate)}
                    className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-primary-600 text-sm font-semibold text-white hover:bg-primary-700"
                  >
                    <LogIn className="h-4 w-4" aria-hidden />
                    Continue as {candidate.name.split(' ')[0]}
                  </button>
                </div>
              ))}
            </div>

            <p className="mt-4 text-[11px] text-slate-500">
              Production sign-in and session handling must be server-backed and use MFA for
              privileged roles. This demo stores only the selected user id in a cookie.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}
