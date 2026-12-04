'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Download,
  Monitor,
  MoreVertical,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePwaInstall } from '@/components/pwa/PwaInstallProvider';

type Role = 'vendor' | 'distributor';

const APPS: Record<
  Role,
  { name: string; shortName: string; description: string; icon: string }
> = {
  vendor: {
    name: 'LPGINTELLIGENCE Vendor',
    shortName: 'Vendor app',
    description: 'Order stock, track deliveries and manage cylinders from your home screen.',
    icon: '/icons/vendor-192.png',
  },
  distributor: {
    name: 'LPGINTELLIGENCE Distributor',
    shortName: 'Distributor app',
    description: 'Work assigned routes, record deliveries and reconcile truck stock offline.',
    icon: '/icons/distributor-192.png',
  },
};

export function InstallAppCard({
  role,
  compact = false,
  allowDismiss = true,
}: {
  role: Role;
  compact?: boolean;
  allowDismiss?: boolean;
}) {
  const { canPrompt, installed, platform, promptInstall } = usePwaInstall(role);
  const app = APPS[role];
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [secure, setSecure] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setSecure(window.isSecureContext);
  }, []);

  useEffect(() => {
    if (!allowDismiss) return;
    try {
      if (window.localStorage.getItem(`lpgintel.install.dismissed.${role}`) === '1') {
        setDismissed(true);
      }
    } catch {
      // Private mode may block storage; keep the card visible.
    }
  }, [allowDismiss, role]);

  function dismiss() {
    setDismissed(true);
    try {
      window.localStorage.setItem(`lpgintel.install.dismissed.${role}`, '1');
    } catch {
      // Ignore storage failures.
    }
  }

  async function install() {
    setBusy(true);
    setMessage(null);
    const outcome = await promptInstall();
    setBusy(false);
    if (outcome === 'unavailable') {
      setMessage('Your browser did not offer an install prompt. Use the device instructions below.');
    }
  }

  if (installed) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-emerald-900">Installed</p>
          <p className="text-[11px] text-emerald-800">
            {app.name} is running as an app on this device.
          </p>
        </div>
      </div>
    );
  }

  if (dismissed) return null;

  const compactBody = (
    <div className="flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={app.icon} alt="" width={36} height={36} className="h-9 w-9 rounded-lg" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-800">Install {app.shortName}</p>
        <p className="truncate text-[11px] text-slate-500">
          {canPrompt ? 'One tap to add to your home screen' : 'Android · iPhone/iPad · Desktop'}
        </p>
      </div>
      {canPrompt ? (
        <button
          type="button"
          onClick={install}
          disabled={busy}
          className="min-h-[36px] shrink-0 rounded-lg bg-accent-500 px-3 text-xs font-semibold text-slate-900 hover:bg-accent-400 disabled:opacity-60"
        >
          {busy ? 'Opening…' : 'Install'}
        </button>
      ) : (
        <Link
          href={`/${role}/install`}
          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Guide
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      )}
    </div>
  );

  if (compact) {
    return (
      <div className="px-4 py-3">
        {compactBody}
        {message ? <p className="mt-1 text-[11px] text-amber-800">{message}</p> : null}
      </div>
    );
  }

  return (
    <section className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-card">
      <div className="flex items-start gap-3 p-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={app.icon} alt="" width={48} height={48} className="h-12 w-12 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-900">{app.name}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{app.description}</p>
        </div>
        {allowDismiss ? (
          <button
            type="button"
            onClick={dismiss}
            aria-label="Not now"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        ) : null}
      </div>

      <div className="border-t border-slate-100 px-4 py-3">
        {canPrompt ? (
          <button
            type="button"
            onClick={install}
            disabled={busy}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-accent-500 text-sm font-bold text-slate-900 hover:bg-accent-400 disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden />
            {busy ? 'Opening install prompt…' : `Install ${app.shortName}`}
          </button>
        ) : (
          <DeviceInstructions platform={platform} role={role} />
        )}
        {!secure ? (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-inset ring-amber-200">
            Full installation requires HTTPS. On an HTTP address (for example a local network
            IP), use your browser menu to add a shortcut, or open the deployed HTTPS preview.
          </p>
        ) : null}
        {message ? (
          <p role="status" className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-inset ring-amber-200">
            {message}
          </p>
        ) : null}
      </div>

      <div className="border-t border-slate-100 bg-slate-50 px-4 py-2.5">
        <p className="text-[11px] text-slate-500">
          Works on Android, iPhone/iPad and desktop. In the browser you can keep using all
          supported flows without installing.
        </p>
      </div>
    </section>
  );
}

function DeviceInstructions({
  platform,
  role,
}: {
  platform: 'ios' | 'android' | 'desktop' | 'unknown';
  role: Role;
}) {
  if (platform === 'ios') {
    return (
      <ol className="space-y-2">
        <Step icon={Share} title="Tap the Share button" hint="In Safari's toolbar, or at the top on iPad." />
        <Step icon={Download} title="Choose Add to Home Screen" hint="Scroll the share sheet if needed." />
        <Step icon={CheckCircle2} title="Tap Add" hint={`${APPS[role].shortName} opens like a native app.`} />
      </ol>
    );
  }

  if (platform === 'android') {
    return (
      <ol className="space-y-2">
        <Step icon={MoreVertical} title="Open the browser menu" hint="Chrome, Edge or Samsung Internet." />
        <Step icon={Download} title="Tap Install app or Add to Home screen" hint="The label depends on the browser." />
        <Step icon={CheckCircle2} title="Confirm" hint={`${APPS[role].shortName} appears with your other apps.`} />
      </ol>
    );
  }

  return (
    <ol className="space-y-2">
      <Step
        icon={Monitor}
        title="Use Chrome or Edge on desktop"
        hint="Click the install icon in the address bar, or ⋮ → Install LPGINTELLIGENCE."
      />
      <Step
        icon={Smartphone}
        title="On Safari for Mac"
        hint="Choose File → Add to Dock, then open it from the Dock."
      />
      <Step
        icon={CheckCircle2}
        title="Confirm"
        hint={`${APPS[role].shortName} opens in its own window.`}
      />
    </ol>
  );
}

function Step({
  icon: Icon,
  title,
  hint,
}: {
  icon: typeof Share;
  title: string;
  hint: string;
}) {
  return (
    <li className="flex items-start gap-2.5">
      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary-50 text-primary-700">
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-slate-800">{title}</span>
        <span className="block text-[11px] text-slate-500">{hint}</span>
      </span>
    </li>
  );
}
