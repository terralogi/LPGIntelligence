import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  Flame,
  LayoutDashboard,
  MapPin,
  ShieldCheck,
  Smartphone,
  Truck,
  Users,
} from 'lucide-react';
import { AppInstallAction } from '@/components/pwa/AppInstallAction';
import { ModeBadge } from '@/components/mode/ModeBadge';
import type { InstallableApp } from '@/lib/pwa-apps';

export const metadata: Metadata = {
  title: 'Platforms',
  description: 'Explore the LPGINTELLIGENCE customer, vendor, distributor and management platforms.',
};

const PLATFORMS: Array<{
  href: string;
  eyebrow: string;
  title: string;
  description: string;
  icon: typeof Smartphone;
  iconTone: string;
  ring: string;
  features: string[];
  modules: string;
  cta: string;
  app?: InstallableApp;
}> = [
  {
    href: '/customer/onboarding',
    eyebrow: 'Available',
    title: 'Customer app',
    description:
      'Customers order LPG, compare cylinder sizes and follow delivery from their phone.',
    icon: Users,
    iconTone: 'bg-primary-600 text-white',
    ring: 'ring-primary-200',
    features: ['Order cylinders', 'Compare sizes', 'Follow delivery'],
    modules: 'Customer ordering',
    cta: 'Open customer app',
  },
  {
    href: '/vendor/onboarding',
    eyebrow: 'Available',
    title: 'Vendor PWA',
    description:
      'Gas shop owners manage stock, orders and cylinder records from a live signed-in workspace.',
    icon: Smartphone,
    iconTone: 'bg-primary-600 text-white',
    ring: 'ring-primary-200',
    features: ['Live stock & ordering', 'Multi-brand ordering', 'M-Pesa-ready payments', 'QR cylinder lookup'],
    modules: 'RetailConnect',
    cta: 'Get started',
    app: 'vendor',
  },
  {
    href: '/distributor/onboarding',
    eyebrow: 'Available',
    title: 'Distributor PWA',
    description:
      'Drivers run optimised routes, capture proof of delivery and keep truck stock accurate.',
    icon: Truck,
    iconTone: 'bg-accent-500 text-slate-900',
    ring: 'ring-accent-200',
    features: ['Route map & checklist', 'Accept / reject orders', 'Truck + depot stock', 'Earnings dashboard'],
    modules: 'DistributorOS',
    cta: 'Open distributor app',
    app: 'distributor',
  },
  {
    href: '/dashboard',
    eyebrow: 'Invite only',
    title: 'Web Dashboard',
    description:
      'Authenticated command centre for brands, distributors, plants, EPRA and platform admins.',
    icon: LayoutDashboard,
    iconTone: 'bg-slate-800 text-white',
    ring: 'ring-slate-200',
    features: ['5 role dashboards', 'Fleet & cylinder map views', 'Compliance reporting', 'Data-dense tables'],
    modules: 'CylinderControl · ComplianceDesk · Filling Plant App · Super Admin',
    cta: 'Sign in to dashboard',
  },
];

const STATS = [
  { label: 'Brands', value: '6', icon: Flame },
  { label: 'Counties', value: '47', icon: MapPin },
  { label: 'EPRA ready', value: '100%', icon: ShieldCheck },
  { label: 'Metrics views', value: '5 roles', icon: BarChart3 },
];

export default function PlatformSelectorPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-slate-300 bg-white">
        <div className="mx-auto flex min-h-[68px] max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3" aria-label="Back to landing page">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary-600 text-white shadow-card">
              <Flame className="h-5 w-5" aria-hidden />
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-bold tracking-tight text-slate-900">LPGINTELLIGENCE</span>
              <span className="block text-[11px] text-slate-500">LPG distribution coordination · Kenya</span>
            </span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-warning" aria-hidden />
              Authenticated platform
              <ModeBadge />
            </span>
            <Link href="/" className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              Back to landing
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <section className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-accent-50 px-3 py-1 text-xs font-semibold text-accent-700 ring-1 ring-inset ring-accent-200">
            <span className="h-1.5 w-1.5 rounded-full bg-accent-500" aria-hidden />
            Multi-platform LPG distribution
          </p>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            One platform.<br />
            <span className="text-primary-600">Every cylinder accounted for.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
            Customer ordering, vendor stock, distributor delivery and regulator-grade
            compliance in a single Kenyan LPG network. Open an app, or sign in to an
            approved workspace.
          </p>
        </section>

        <section aria-label="Platforms" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {PLATFORMS.map((platform) => {
            const Icon = platform.icon;
            return (
              <article
                key={platform.href}
                className="group flex flex-col rounded-xl border border-slate-300 bg-white shadow-card transition-all hover:-translate-y-0.5 hover:border-primary-400 hover:shadow-float"
              >
                <Link href={platform.href} className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between">
                    <span
                      className={`grid h-12 w-12 place-items-center rounded-xl ${platform.iconTone} shadow-card`}
                    >
                      <Icon className="h-6 w-6" aria-hidden />
                    </span>
                    <span className="rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500 ring-1 ring-inset ring-slate-200">
                      {platform.eyebrow}
                    </span>
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-primary-700">
                    {platform.title}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{platform.description}</p>
                  <ul className="mt-4 space-y-1.5">
                    {platform.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2 text-xs text-slate-600">
                        <span className="grid h-4 w-4 place-items-center rounded-full bg-primary-50 text-primary-600">
                          <ArrowRight className="h-2.5 w-2.5" aria-hidden />
                        </span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-[11px] font-medium text-slate-500">
                    Includes: {platform.modules}
                  </p>
                </Link>
                <div className="mt-5 flex gap-2 px-5 pb-5">
                  <Link
                    href={platform.href}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-between rounded-lg bg-slate-50 px-3 text-sm font-semibold text-primary-700 ring-1 ring-inset ring-slate-200 group-hover:bg-primary-600 group-hover:text-white group-hover:ring-primary-600"
                  >
                    {platform.cta}
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                  {platform.app ? <AppInstallAction app={platform.app} /> : null}
                </div>
              </article>
            );
          })}
        </section>

        <section aria-label="Network at a glance" className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STATS.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="rounded-lg border border-slate-300 bg-white p-4 shadow-card">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">{stat.value}</p>
                <p className="text-xs text-slate-500">{stat.label}</p>
              </div>
            );
          })}
        </section>

        <section className="mt-8 grid gap-4 rounded-xl border border-slate-300 bg-white p-5 shadow-card sm:grid-cols-3">
          <div className="sm:col-span-1">
            <h2 className="text-sm font-bold text-slate-900">Built for the Kenyan market</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Prices in Kenyan Shillings, M-Pesa first, EPRA compliance baked in.
            </p>
          </div>
          <div className="grid gap-2 sm:col-span-2 sm:grid-cols-3">
            <Fact label="Currency" value="KES 3,200" />
            <Fact label="Cylinder sizes" value="3 – 48 kg" />
            <Fact label="Phone format" value="+254 7XX XXX XXX" />
            <Fact label="Regulator" value="EPRA" />
            <Fact label="Payments" value="M-Pesa + cash" />
            <Fact label="Languages" value="English / Kiswahili" />
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-300 py-6">
        <p className="mx-auto max-w-6xl px-4 text-xs text-slate-500 sm:px-6">
          © 2026 LPGINTELLIGENCE. All rights reserved.
        </p>
      </footer>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-inset ring-slate-100">
      <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className="text-xs font-semibold text-slate-800">{value}</p>
    </div>
  );
}
