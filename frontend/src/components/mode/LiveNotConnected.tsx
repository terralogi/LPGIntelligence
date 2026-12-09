'use client';

import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';

export function LiveNotConnected({ area }: { area: string }) {
  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    window.location.assign('/dashboard');
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-xl border border-slate-300 bg-white p-6 text-center shadow-card">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-600">
            <ShieldAlert className="h-6 w-6" aria-hidden />
          </span>
          <h1 className="mt-3 text-lg font-bold text-slate-900">
            Live {area} is not available yet
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            This workspace does not have a live data connection in this
            environment. Sign in with an approved account or contact the team for
            access.
          </p>
          <div className="mt-4 space-y-2">
            <Link
              href="/dashboard"
              className="flex min-h-[44px] items-center justify-center rounded-lg bg-primary-600 px-4 text-sm font-semibold text-white hover:bg-primary-700"
            >
              Back to portal entry
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Sign out
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
