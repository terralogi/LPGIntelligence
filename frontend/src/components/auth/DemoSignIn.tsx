'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { DemoAccountsPanel } from '@/components/auth/DemoAccountsPanel';
import type { DemoAccount } from '@/lib/auth';

export function DemoSignIn({ accounts }: { accounts: DemoAccount[] }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function choose(account: DemoAccount) {
    setBusy(account.key);
    setError(null);
    try {
      const response = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountKey: account.key }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? 'Demo sign-in failed.');
      window.location.assign('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed.');
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      {error ? (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800">
          {error}
        </div>
      ) : null}
      {busy ? (
        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
          Opening demo workspace…
        </p>
      ) : null}
      <DemoAccountsPanel accounts={accounts} busy={busy} onSelect={choose} />
    </div>
  );
}
