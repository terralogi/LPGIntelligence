'use client';

import { Loader2, LogIn, UserRound } from 'lucide-react';
import type { DemoAccount } from '@/lib/auth';

export function DemoAccountsPanel({
  accounts,
  busy,
  onSelect,
}: {
  accounts: DemoAccount[];
  busy: string | null;
  onSelect: (account: DemoAccount) => void;
}) {
  if (accounts.length === 0) return null;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-bold text-slate-900">Demo accounts</h2>
        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
          Preview only
        </span>
      </div>
      <p className="mt-1 max-w-xl text-xs text-slate-500">
        Pick a demo identity to enter its authorized workspace. Users with one
        membership go straight in; multi-workspace users choose after signing in.
      </p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {accounts.map((account) => (
          <div
            key={account.key}
            className="flex flex-col rounded-xl border border-slate-300 bg-white p-4 shadow-card"
          >
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary-600 text-xs font-bold text-white">
                {account.initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900">{account.name}</p>
                <p className="truncate text-[11px] text-slate-500">
                  {account.roleLabel} · {account.organization}
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {account.memberships.map((role) => (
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
              onClick={() => onSelect(account)}
              disabled={busy !== null}
              className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-primary-600 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
            >
              {busy === account.key ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <LogIn className="h-4 w-4" aria-hidden />
              )}
              {busy === account.key
                ? 'Signing in…'
                : `Continue as ${account.name.split(' ')[0]}`}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
