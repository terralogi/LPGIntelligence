'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Flame,
  Loader2,
  LogIn,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import type { AuthUser } from '@/lib/auth';
import type { Workspace } from '@/lib/workspaces';

type BusyKey = 'password' | 'google' | string | null;

export function DashboardEntry({
  user,
  workspaces,
  denied,
  workspace,
  nextPath,
}: {
  user: AuthUser | null;
  workspaces: Workspace[];
  denied: boolean;
  workspace?: Workspace;
  nextPath?: string;
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<BusyKey>(null);
  const [error, setError] = useState<string | null>(null);
  const destination = nextPath ?? '/dashboard';
  const signInHeading = workspace
    ? `Sign in to your ${workspace.shortTitle.toLowerCase()} workspace`
    : 'Sign in to your workspace';
  const signInDescription = workspace
    ? `Continue with your approved Google account or platform credentials for ${workspace.organization}.`
    : 'Continue with your approved Google account or your platform credentials.';

  async function signIn(path: string, payload: Record<string, unknown>, key: BusyKey) {
    setBusy(key);
    setError(null);
    try {
      const response = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? 'Sign-in failed.');
      }
      window.location.assign(destination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
      setBusy(null);
    }
  }

  async function switchAccount() {
    setBusy('switch');
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    window.location.assign(user?.isDemo ? '/demo' : '/dashboard');
  }

  function submitPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!username.trim() || !password) {
      setError('Enter your username/email and password.');
      return;
    }
    void signIn('/api/auth/login', { username: username.trim(), password }, 'password');
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-slate-300 bg-white">
        <div className="mx-auto flex min-h-[68px] max-w-5xl items-center gap-3 px-4 sm:px-6">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary-600 text-white shadow-card">
            <Flame className="h-5 w-5" aria-hidden />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold tracking-tight text-slate-900">LPGINTEL</p>
            <p className="text-[11px] text-slate-500">Web portal · Kenya</p>
          </div>
          <Link href="/platforms" className="ml-auto text-xs font-medium text-slate-500 hover:text-slate-800">
            All platforms
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        {denied ? (
          <div role="alert" className="mb-6 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <p>
              You do not have access to that workspace. Choose one of your authorized
              workspaces below.
            </p>
          </div>
        ) : null}

        {error ? (
          <div role="alert" className="mb-6 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800">
            {error}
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
                {user.roleLabel || user.organization ? (
                  <p className="truncate text-xs text-slate-500">
                    {[user.roleLabel, user.organization].filter(Boolean).join(' · ')}
                  </p>
                ) : (
                  <p className="truncate text-xs text-slate-500">
                    No role or workspace assigned yet
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => void switchAccount()}
                disabled={busy !== null}
                className="min-h-[40px] rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                {busy === 'switch' ? 'Signing out…' : 'Use a different account'}
              </button>
            </div>

            {workspaces.length === 0 ? (
              <div
                role="status"
                className="mt-8 rounded-xl border border-amber-300 bg-amber-50 p-5 shadow-card"
              >
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-800">
                    <ShieldAlert className="h-5 w-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <h1 className="text-lg font-bold text-slate-900">
                      Your account needs workspace access
                    </h1>
                    <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-700">
                      You are signed in, but no role or workspace has been assigned to this
                      account yet. Ask your organization administrator to grant access, then
                      sign in again.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void switchAccount()}
                        disabled={busy !== null}
                        className="inline-flex min-h-[40px] items-center rounded-lg bg-primary-600 px-3 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
                      >
                        {busy === 'switch' ? 'Signing out…' : 'Sign out'}
                      </button>
                      <a
                        href="mailto:support@lpgdel.com"
                        className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Contact support
                      </a>
                      <Link
                        href="/"
                        className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Back to home
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <h1 className="mt-8 text-2xl font-extrabold tracking-tight text-slate-900">
                  Choose your workspace
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  You have access to {workspaces.length} workspace
                  {workspaces.length === 1 ? '' : 's'}. Each one opens its own navigation and
                  data scope.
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
                      <p className="text-xs font-medium text-slate-600">
                        {workspace.organization}
                      </p>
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
              </>
            )}
          </section>
        ) : (
          <section className="overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-float lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,430px)]">
            <div className="hidden flex-col justify-between bg-primary-800 p-8 text-white lg:flex">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-primary-100 ring-1 ring-inset ring-white/20">
                  <Flame className="h-3.5 w-3.5" aria-hidden />
                  LPG operations portal
                </span>
                <h2 className="mt-6 max-w-sm text-3xl font-extrabold leading-tight tracking-tight">
                  Run your LPG operations from one workspace.
                </h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-primary-100">
                  Orders, stock, dispatch, inspections and compliance — connected for your
                  team.
                </p>
              </div>

              <ul className="mt-8 space-y-3 text-sm text-primary-50">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-400" aria-hidden />
                  <span>Sign in with your approved Google account or platform credentials.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-400" aria-hidden />
                  <span>Workspaces scoped to your role and organization.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-400" aria-hidden />
                  <span>Brands, depots and plants in one coordinated platform.</span>
                </li>
              </ul>

              <p className="mt-8 text-xs text-primary-200">
                LPGINTEL · LPG distribution coordination for Kenya
              </p>
            </div>

            <div className="p-5 sm:p-7">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-primary-700">
                    {workspace ? workspace.scope : 'Welcome back'}
                  </p>
                  <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
                    {signInHeading}
                  </h1>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                    {signInDescription}
                  </p>
                </div>
                <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-800 ring-1 ring-inset ring-emerald-200 sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden />
                  Live
                </span>
              </div>

              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                <h2 className="text-sm font-bold text-slate-900">Continue with Google</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Use the Google account approved for your organization.
                </p>
                <div className="mt-3">
                  <GoogleSignInButton
                    onCredential={(credential) =>
                      void signIn('/api/auth/google', { credential }, 'google')
                    }
                    onError={setError}
                    disabled={busy !== null}
                  />
                </div>
              </div>

              <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wide text-slate-400">
                <span className="h-px flex-1 bg-slate-200" />
                or use email
                <span className="h-px flex-1 bg-slate-200" />
              </div>

              <form onSubmit={submitPassword} className="space-y-3.5">
                <div>
                  <label htmlFor="username" className="block text-xs font-semibold text-slate-700">
                    Username or email
                  </label>
                  <input
                    id="username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    placeholder="you@company.co.ke"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    className="mt-1.5 min-h-[46px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none placeholder:text-slate-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="password" className="block text-xs font-semibold text-slate-700">
                      Password
                    </label>
                    <span className="text-[11px] text-slate-400">Contact admin to reset</span>
                  </div>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Your password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="mt-1.5 min-h-[46px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none placeholder:text-slate-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy !== null}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-primary-600 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
                >
                  {busy === 'password' ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <LogIn className="h-4 w-4" aria-hidden />
                  )}
                  {busy === 'password' ? 'Signing in…' : 'Sign in to workspace'}
                </button>
              </form>

              <p className="mt-4 text-center text-[11px] leading-relaxed text-slate-500">
                Access is approved by your organization administrator. Ask our team about a guided
                walkthrough if you need one.
              </p>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
