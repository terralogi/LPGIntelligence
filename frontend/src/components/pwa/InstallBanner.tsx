'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Download, Monitor, Share, X } from 'lucide-react';
import { usePwaInstall } from '@/components/pwa/PwaInstallProvider';

const APPS = {
  vendor: {
    name: 'LPGINTELLIGENCE Vendor',
    icon: '/icons/vendor-192.png',
    guide: '/vendor/install',
  },
  distributor: {
    name: 'LPGINTELLIGENCE Distributor',
    icon: '/icons/distributor-192.png',
    guide: '/distributor/install',
  },
} as const;

export function InstallBanner({ role }: { role: 'vendor' | 'distributor' }) {
  const { canPrompt, installed, platform, promptInstall } = usePwaInstall();
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const app = APPS[role];

  useEffect(() => {
    try {
      if (window.localStorage.getItem(`lpgintel.install.banner.${role}`) === '1') {
        setDismissed(true);
      }
    } catch {
      // Ignore storage failures in private mode.
    }
  }, [role]);

  function dismiss() {
    setDismissed(true);
    try {
      window.localStorage.setItem(`lpgintel.install.banner.${role}`, '1');
    } catch {
      // Ignore storage failures.
    }
  }

  async function install() {
    setBusy(true);
    await promptInstall();
    setBusy(false);
  }

  if (installed || dismissed) return null;

  const hint = canPrompt
    ? 'Add it to your home screen for faster access.'
    : platform === 'ios'
      ? 'Tap Share, then Add to Home Screen.'
      : platform === 'desktop'
        ? 'Use the install icon in your browser address bar.'
        : 'Open the browser menu, then Install app.';

  return (
    <div className="flex items-center gap-2 rounded-lg border border-primary-200 bg-primary-50 p-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={app.icon} alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-primary-900">Install {app.name}</p>
        <p className="truncate text-[11px] text-primary-800">{hint}</p>
      </div>

      {canPrompt ? (
        <button
          type="button"
          onClick={install}
          disabled={busy}
          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg bg-primary-600 px-3 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
        >
          <Download className="h-3.5 w-3.5" aria-hidden />
          {busy ? '…' : 'Install'}
        </button>
      ) : (
        <Link
          href={app.guide}
          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg bg-primary-600 px-3 text-xs font-semibold text-white hover:bg-primary-700"
        >
          {platform === 'ios' ? (
            <Share className="h-3.5 w-3.5" aria-hidden />
          ) : platform === 'desktop' ? (
            <Monitor className="h-3.5 w-3.5" aria-hidden />
          ) : (
            <Download className="h-3.5 w-3.5" aria-hidden />
          )}
          How to
        </Link>
      )}

      <button
        type="button"
        onClick={dismiss}
        aria-label="Not now"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-primary-700 hover:bg-primary-100"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
