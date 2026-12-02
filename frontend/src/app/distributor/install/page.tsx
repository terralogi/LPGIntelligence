import {
  CheckCircle2,
  Map as MapIcon,
  Monitor,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import { MobileHeader } from '@/components/mobile/MobileHeader';
import { InstallAppCard } from '@/components/pwa/InstallAppCard';

const BENEFITS = [
  { icon: MapIcon, title: 'Route at a glance', hint: 'Open your downloaded assignment without searching.' },
  { icon: WifiOff, title: 'Field-ready offline shell', hint: 'Keep the route list available when signal drops.' },
  { icon: Smartphone, title: 'Separate driver identity', hint: 'Install beside the vendor app without mixing tasks.' },
];

const DEVICES = [
  { name: 'Android', hint: 'Chrome, Edge or Samsung Internet', icon: Smartphone },
  { name: 'iPhone / iPad', hint: 'Safari · Share → Add to Home Screen', icon: Smartphone },
  { name: 'Desktop', hint: 'Chrome/Edge install icon · Safari Add to Dock', icon: Monitor },
];

export default function DistributorInstallPage() {
  return (
    <div>
      <MobileHeader
        title="Install app"
        subtitle="LPGINTELLIGENCE Distributor"
        backHref="/distributor/profile"
      />

      <div className="space-y-6 px-4 py-4">
        <InstallAppCard role="distributor" allowDismiss={false} />

        <section>
          <h2 className="mb-2 text-sm font-bold text-slate-900">Why install?</h2>
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-300 bg-white shadow-card">
            {BENEFITS.map((benefit) => (
              <li key={benefit.title} className="flex items-start gap-3 px-3 py-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary-50 text-primary-700">
                  <benefit.icon className="h-4 w-4" aria-hidden />
                </span>
                <div>
                  <p className="text-xs font-semibold text-slate-800">{benefit.title}</p>
                  <p className="text-[11px] text-slate-500">{benefit.hint}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-bold text-slate-900">Device support</h2>
          <ul className="grid gap-2">
            {DEVICES.map((device) => (
              <li
                key={device.name}
                className="flex items-center gap-3 rounded-lg border border-slate-300 bg-white px-3 py-2.5"
              >
                <device.icon className="h-4 w-4 shrink-0 text-slate-500" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-800">{device.name}</p>
                  <p className="text-[11px] text-slate-500">{device.hint}</p>
                </div>
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
              </li>
            ))}
          </ul>
        </section>

        <p className="text-[11px] leading-relaxed text-slate-500">
          Installation is optional. Do not interact with the app while driving; complete
          delivery steps only when parked.
        </p>
      </div>
    </div>
  );
}
