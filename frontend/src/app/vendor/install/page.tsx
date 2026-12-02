import {
  Bell,
  CheckCircle2,
  Monitor,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import { MobileHeader } from '@/components/mobile/MobileHeader';
import { InstallAppCard } from '@/components/pwa/InstallAppCard';

const BENEFITS = [
  { icon: Bell, title: 'Faster access', hint: 'Open from your home screen without typing a URL.' },
  { icon: WifiOff, title: 'Works offline', hint: 'Open the last saved shell and data when the network drops.' },
  { icon: Smartphone, title: 'Feels native', hint: 'Full-screen vendor workspace with its own app identity.' },
];

const DEVICES = [
  { name: 'Android', hint: 'Chrome, Edge or Samsung Internet', icon: Smartphone },
  { name: 'iPhone / iPad', hint: 'Safari · Share → Add to Home Screen', icon: Smartphone },
  { name: 'Desktop', hint: 'Chrome/Edge install icon · Safari Add to Dock', icon: Monitor },
];

export default function VendorInstallPage() {
  return (
    <div>
      <MobileHeader
        title="Install app"
        subtitle="LPGINTELLIGENCE Vendor"
        backHref="/vendor/profile"
      />

      <div className="space-y-6 px-4 py-4">
        <InstallAppCard role="vendor" allowDismiss={false} />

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
          Installation is optional. All essential vendor flows still work in the browser, and
          you can remove the installed app at any time from your device settings.
        </p>
      </div>
    </div>
  );
}
