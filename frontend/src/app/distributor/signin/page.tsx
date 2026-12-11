'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Flame, Loader2, LogIn } from 'lucide-react';

export default function DistributorSignInPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: email.trim().toLowerCase(),
          password,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error ?? 'Sign-in failed.');
      }
      window.location.assign('/distributor/pending');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-background">
      <header className="flex min-h-[60px] items-center gap-2 border-b border-slate-300 bg-white px-4">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary-600 text-white">
          <Flame className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <p className="text-sm font-bold text-slate-900">LPGINTEL</p>
          <p className="text-[11px] text-slate-500">Driver sign-in</p>
        </div>
      </header>

      <main className="flex-1 px-4 py-8">
        <div className="rounded-xl border border-slate-300 bg-white p-6 shadow-card">
          <h1 className="text-lg font-bold text-slate-900">
            Sign in to your driver account
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Use the email and password you created during driver onboarding.
          </p>

          {error ? (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800"
            >
              {error}
            </p>
          ) : null}

          <form onSubmit={submit} className="mt-4 space-y-3.5">
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-slate-700"
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="ops@yourcompany.co.ke"
                className="mt-1.5 min-h-[46px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none placeholder:text-slate-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
              />
            </div>
            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-slate-700"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Your password"
                className="mt-1.5 min-h-[46px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none placeholder:text-slate-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-primary-600 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <LogIn className="h-4 w-4" aria-hidden />
              )}
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-slate-500">
            New driver?{' '}
            <Link
              href="/distributor/signup"
              className="font-semibold text-primary-700 underline"
            >
              Sign up / register as a driver
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
