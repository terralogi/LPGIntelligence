'use client';

import Link from 'next/link';
import { Clock3, Flame, ShieldCheck } from 'lucide-react';

export function DistributorPendingView() {
  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    window.location.assign('/dashboard');
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-background">
      <header className="flex min-h-[60px] items-center gap-2 border-b border-slate-300 bg-white px-4">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary-600 text-white">
          <Flame className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <p className="text-sm font-bold text-slate-900">LPGINTEL</p>
          <p className="text-[11px] text-slate-500">Driver setup</p>
        </div>
      </header>

      <main className="flex-1 px-4 py-8">
        <div className="rounded-xl border border-slate-300 bg-white p-6 text-center shadow-card">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-amber-50 text-amber-700">
            <Clock3 className="h-6 w-6" aria-hidden />
          </span>
          <h1 className="mt-3 text-lg font-bold text-slate-900">
            Driver registration received
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Your distributor account has been created and is pending approval by a
            platform administrator. You will be able to open routes and inventory
            once it is approved.
          </p>
          <div className="mt-4 flex items-start gap-2 rounded-lg bg-primary-50 px-3 py-2.5 text-left text-xs text-primary-800 ring-1 ring-inset ring-primary-200">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <p>
              Keep your phone and email available — we may contact you to confirm
              your EPRA licence and warehouse details.
            </p>
          </div>
          <div className="mt-5 space-y-2">
            <Link
              href="/"
              className="flex min-h-[44px] items-center justify-center rounded-lg bg-primary-600 px-4 text-sm font-semibold text-white hover:bg-primary-700"
            >
              Back to home
            </Link>
            <Link
              href="/distributor/profile"
              className="flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              View or update depot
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
