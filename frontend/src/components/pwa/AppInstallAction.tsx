'use client';

import { CheckCircle2, Download } from 'lucide-react';
import { useInstalledApp } from '@/components/pwa/PwaInstallProvider';
import { PWA_APPS, type InstallableApp } from '@/lib/pwa-apps';

export function AppInstallAction({ app }: { app: InstallableApp }) {
  const installed = useInstalledApp(app);
  const target = PWA_APPS[app];

  if (installed) {
    return (
      <span className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
        Installed
      </span>
    );
  }

  return (
    <a
      href={`${target.home}?install=1`}
      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
    >
      <Download className="h-3.5 w-3.5" aria-hidden />
      Install app
    </a>
  );
}
