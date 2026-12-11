import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Factory,
  Flame,
  Package,
  ShieldCheck,
  Smartphone,
  Store,
  Truck,
  Users,
  Wallet,
  WifiOff,
} from 'lucide-react';
import { LandingHeader } from '@/components/landing/LandingHeader';
import { AppInstallAction } from '@/components/pwa/AppInstallAction';
import type { InstallableApp } from '@/lib/pwa-apps';

export const metadata: Metadata = {
  title: 'LPGINTELLIGENCE | LPG Distribution Coordination in Kenya',
  description:
    "Explore LPGINTELLIGENCE's customer, vendor, delivery and management workflows for coordinating LPG orders, stock and deliveries in Kenya.",
};

const VALUES = [
  {
    icon: ClipboardList,
    title: 'Clearer orders',
    body: 'Keep requested quantities and order status easy to follow.',
  },
  {
    icon: Truck,
    title: 'Coordinated handoffs',
    body: 'Connect shop, depot and delivery workflows in one sequence.',
  },
  {
    icon: BarChart3,
    title: 'Useful records',
    body: 'Review stock movements and operational activity in context.',
  },
];

const STEPS = [
  {
    icon: Smartphone,
    title: 'Place a request',
    body: 'Customers explore ordering; vendors prepare stock requests.',
  },
  {
    icon: ClipboardList,
    title: 'Coordinate fulfillment',
    body: 'Authorized depot teams review orders, stock and assignments.',
  },
  {
    icon: Truck,
    title: 'Record delivery',
    body: 'Delivery teams capture quantities, exceptions and supporting records.',
  },
  {
    icon: BarChart3,
    title: 'Review activity',
    body: 'Authorized teams follow order, stock and reporting information.',
  },
];

const AUDIENCES = [
  {
    icon: Users,
    title: 'Customers',
    body: 'Order LPG and follow delivery details.',
    action: 'Open customer app',
    href: '/customer/onboarding',
  },
  {
    icon: Store,
    title: 'Vendors',
    body: 'Prepare stock orders, follow deliveries and review cylinder records.',
    action: 'Get started',
    href: '/vendor/onboarding',
  },
  {
    icon: Truck,
    title: 'Drivers',
    body: 'Work through assigned stops and record delivery handoffs.',
    action: 'Open distributor app',
    href: '/distributor/onboarding',
  },
  {
    icon: Building2,
    title: 'Depot teams',
    body: 'Coordinate orders, truck loads, stock and reconciliation.',
    action: 'Sign in',
    href: '/dashboard',
  },
  {
    icon: BarChart3,
    title: 'Brand teams',
    body: 'Review distribution performance and traceability records.',
    action: 'Sign in',
    href: '/dashboard',
  },
  {
    icon: Factory,
    title: 'Plant teams',
    body: 'Connect intake, inspection records, queues and dispatch documentation.',
    action: 'Sign in',
    href: '/dashboard',
  },
  {
    icon: ShieldCheck,
    title: 'Authorized regulatory users',
    body: 'Review permitted information through agreed access and processes.',
    action: 'Discuss access',
    href: '#contact',
  },
];

const PLATFORMS: Array<{
  icon: typeof Smartphone;
  audience: string;
  title: string;
  capabilities: string[];
  modules: string;
  status: string;
  href: string;
  cta: string;
  app?: InstallableApp;
}> = [
  {
    icon: Smartphone,
    audience: 'For customers',
    title: 'Customer app',
    capabilities: ['Order cylinders', 'Compare sizes', 'Follow delivery'],
    modules: 'Customer ordering',
    status: 'Available',
    href: '/customer/onboarding',
    cta: 'Open customer app',
  },
  {
    icon: Store,
    audience: 'For gas shops',
    title: 'Vendor app',
    capabilities: ['Live stock & ordering', 'Track cylinders', 'M-Pesa-ready payments'],
    modules: 'RetailConnect',
    status: 'Available',
    href: '/vendor/onboarding',
    cta: 'Get started',
    app: 'vendor',
  },
  {
    icon: Truck,
    audience: 'For drivers',
    title: 'Distributor app',
    capabilities: ['Assigned routes', 'Delivery checklist', 'Truck stock'],
    modules: 'DistributorOS',
    status: 'Available',
    href: '/distributor/onboarding',
    cta: 'Open distributor app',
    app: 'distributor',
  },
  {
    icon: Building2,
    audience: 'For operations teams',
    title: 'Management portal',
    capabilities: ['Brand, depot, plant, EPRA and admin workspaces', 'Stock and dispatch', 'Compliance workspace'],
    modules: 'CylinderControl · ComplianceDesk · Filling Plant App · Super Admin',
    status: 'Invite only',
    href: '/dashboard',
    cta: 'Sign in',
  },
];

const PRIORITIES = [
  {
    icon: Wallet,
    title: 'KES and local context',
    body: 'Familiar amounts, cylinder sizes, towns and landmarks.',
  },
  {
    icon: CreditCard,
    title: 'M-Pesa-aware payment journeys',
    body: 'Clear request, pending and verified states when connected.',
  },
  {
    icon: Smartphone,
    title: 'Mobile-first workflows',
    body: 'Large labelled controls and concise operational screens.',
  },
  {
    icon: WifiOff,
    title: 'Connectivity-aware design',
    body: 'Distinguish cached information, device drafts and confirmed records.',
  },
];

const FAQS = [
  {
    q: 'Who is LPGINTELLIGENCE for?',
    a: 'Customers, gas shops, delivery teams and authorized operational users across the LPG distribution workflow. Availability depends on the release and participating operators.',
  },
  {
    q: 'Is LPGINTELLIGENCE a gas supplier?',
    a: 'LPGINTELLIGENCE is presented here as a coordination platform. Supplier relationships and fulfilment responsibility are set by the actual commercial terms.',
  },
  {
    q: 'Can I use it on my phone?',
    a: 'Yes. The vendor and distributor apps are installable PWAs; installation support depends on the browser and device.',
  },
  {
    q: 'Does it work offline?',
    a: 'The apps include an offline shell and connection indicators. Submitted requests, payments and live operational data require a connection.',
  },
  {
    q: 'Can I pay using M-Pesa?',
    a: 'M-Pesa payment journeys are being rolled out with participating operators. No payment is initiated from the public site.',
  },
  {
    q: 'Is LPGINTELLIGENCE approved by EPRA?',
    a: 'No approval or endorsement is implied. EPRA workspaces are for approved regulatory users and do not represent official access or certification.',
  },
  {
    q: 'Where is the service available?',
    a: 'We are starting with Kenyan examples such as Nairobi, Mombasa, Kisumu, Nakuru and Eldoret. Contact the team to confirm coverage for your area.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:shadow-card"
      >
        Skip to content
      </a>

      <LandingHeader />

      <main id="main">
        {/* Hero */}
        <section aria-labelledby="hero-title" className="bg-background">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-12 pt-12 sm:px-6 sm:pb-16 sm:pt-16 lg:grid-cols-2 lg:items-center lg:gap-12 lg:pb-20 lg:pt-20">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800 ring-1 ring-inset ring-primary-200">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-500" aria-hidden />
                Built for LPG coordination in Kenya
              </p>
              <h1
                id="hero-title"
                className="mt-4 text-4xl font-extrabold leading-[1.05] tracking-tight text-slate-900 sm:text-5xl lg:text-[56px]"
              >
                LPG distribution.{' '}
                <span className="text-primary-600">Better connected.</span>
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Bring customers, gas shops, delivery teams and operations into one connected
                workflow — from ordering cylinders to coordinating deliveries and keeping
                clearer records.
              </p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link
                  href="/vendor/onboarding"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-primary-600 px-5 text-sm font-semibold text-white hover:bg-primary-700"
                >
                  Get started
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-[48px] items-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Sign in
                </Link>
              </div>
              <p className="mt-4 text-xs font-medium text-slate-500">
                Customer ordering · Vendor stock management · Delivery coordination · Operational
                oversight
              </p>
            </div>

            <div aria-label="Product highlights" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <div className="mx-auto w-full max-w-sm rounded-xl border border-slate-300 bg-white p-4 shadow-card sm:max-w-none">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary-700 ring-1 ring-inset ring-primary-200">
                    Vendor ordering
                  </span>
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-slate-600">
                    <Smartphone className="h-4 w-4" aria-hidden />
                  </span>
                </div>
                <p className="mt-3 text-[11px] text-slate-500">Gas shop</p>
                <p className="text-sm font-bold text-slate-900">New order</p>
                <div className="mt-2 rounded-lg border border-slate-200">
                  <div className="flex items-center justify-between px-3 py-2 text-xs">
                    <span className="text-slate-600">Rubis · 6 kg</span>
                    <span className="font-medium text-slate-800">2 × KES 1,350</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2 text-xs">
                    <span className="text-slate-600">Delivery</span>
                    <span className="font-medium text-slate-800">KES 300</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-200 px-3 py-2">
                    <span className="text-xs font-semibold text-slate-700">Order total</span>
                    <span className="text-sm font-extrabold tabular-nums text-slate-900">KES 3,000</span>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
                  <Package className="h-3.5 w-3.5" aria-hidden />
                  Delivery status · Awaiting confirmation
                </div>
              </div>

              <div className="hidden rounded-xl border border-slate-300 bg-white p-4 shadow-card sm:block">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 ring-1 ring-inset ring-slate-300">
                    Depot operations
                  </span>
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary-50 text-primary-700">
                    <Building2 className="h-4 w-4" aria-hidden />
                  </span>
                </div>
                <p className="mt-3 text-[11px] text-slate-500">Distributor depot</p>
                <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
                  <div className="rounded-lg bg-slate-50 py-1.5">
                    <p className="text-base font-bold tabular-nums text-slate-900">12</p>
                    <p className="text-[9px] uppercase text-slate-500">Pending</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 py-1.5">
                    <p className="text-base font-bold tabular-nums text-slate-900">4</p>
                    <p className="text-[9px] uppercase text-slate-500">Vehicles</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 py-1.5">
                    <p className="text-base font-bold tabular-nums text-slate-900">486</p>
                    <p className="text-[9px] uppercase text-slate-500">Full</p>
                  </div>
                </div>
                <div className="mt-3 space-y-1.5">
                  {[
                    { label: '13 kg', width: '78%' },
                    { label: '6 kg', width: '54%' },
                    { label: '26.5 kg', width: '32%' },
                  ].map((bar) => (
                    <div key={bar.label} className="flex items-center gap-2 text-[10px] text-slate-500">
                      <span className="w-12 shrink-0">{bar.label}</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <span className="block h-full rounded-full bg-primary-600" style={{ width: bar.width }} />
                      </span>
                      <span className="w-8 shrink-0 text-right tabular-nums">{bar.width}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] text-slate-600">
                  Today's route · 4 stops assigned
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Value strip */}
        <section aria-label="Product values" className="border-y border-slate-300 bg-white">
          <div className="mx-auto grid max-w-6xl gap-4 px-4 py-10 sm:grid-cols-3 sm:px-6 sm:py-12">
            {VALUES.map((value) => (
              <div key={value.title} className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary-50 text-primary-700">
                  <value.icon className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{value.title}</h2>
                  <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{value.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-24">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-primary-700">How it works</p>
              <h2 id="how-title" className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                From request to delivery, with clearer handoffs.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                Availability and supported workflows depend on the release and participating
                operators.
              </p>
            </div>

            <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => (
                <li key={step.title} className="rounded-xl border border-slate-300 bg-white p-4 shadow-card">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-primary-600 text-xs font-bold text-white">
                      {index + 1}
                    </span>
                    <step.icon className="h-5 w-5 text-primary-600" aria-hidden />
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-slate-900">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Who it's for */}
        <section id="who-its-for" aria-labelledby="who-title" className="scroll-mt-24 border-y border-slate-300 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-primary-700">Who it&apos;s for</p>
              <h2 id="who-title" className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Different roles. One coordinated ecosystem.
              </h2>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {AUDIENCES.map((audience) => (
                <article key={audience.title} className="flex flex-col rounded-xl border border-slate-300 bg-background p-4">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-white text-primary-700 ring-1 ring-inset ring-slate-300">
                    <audience.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="mt-3 text-sm font-bold text-slate-900">{audience.title}</h3>
                  <p className="mt-1 flex-1 text-sm leading-relaxed text-slate-600">{audience.body}</p>
                  {audience.href.startsWith('#') ? (
                    <a
                      href={audience.href}
                      className="mt-3 inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-primary-700 hover:underline"
                    >
                      {audience.action}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </a>
                  ) : (
                    <Link
                      href={audience.href}
                      className="mt-3 inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-primary-700 hover:underline"
                    >
                      {audience.action}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </Link>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Platforms */}
        <section id="platforms" aria-labelledby="platforms-title" className="scroll-mt-24">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-primary-700">Platforms</p>
              <h2 id="platforms-title" className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Choose your workspace.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                Customer, vendor and distributor apps are ready to use. Management
                workspaces are available to approved organizations.
              </p>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {PLATFORMS.map((platform) => (
                <article key={platform.title} className="flex flex-col rounded-xl border border-slate-300 bg-white p-4 shadow-card">
                  <div className="flex items-center justify-between gap-2">
                    <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary-50 text-primary-700">
                      <platform.icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${
                        platform.status === 'Available'
                          ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                          : platform.status === 'Invite only'
                            ? 'bg-sky-50 text-sky-700 ring-sky-200'
                            : 'bg-slate-50 text-slate-600 ring-slate-200'
                      }`}
                    >
                      {platform.status}
                    </span>
                  </div>
                  <p className="mt-3 text-[11px] font-medium uppercase tracking-wide text-slate-500">
                    {platform.audience}
                  </p>
                  <h3 className="text-base font-bold text-slate-900">{platform.title}</h3>
                  <ul className="mt-2 flex-1 space-y-1">
                    {platform.capabilities.map((capability) => (
                      <li key={capability} className="flex items-center gap-1.5 text-xs text-slate-600">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden />
                        {capability}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                    <span className="font-semibold text-slate-700">Includes:</span>{' '}
                    {platform.modules}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Link
                      href={platform.href}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-between rounded-lg bg-primary-600 px-3 text-xs font-semibold text-white hover:bg-primary-700"
                    >
                      {platform.cta}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </Link>
                    {platform.app ? <AppInstallAction app={platform.app} /> : null}
                  </div>
                </article>
              ))}
            </div>

            <p className="mt-4 text-[11px] text-slate-500">
              Management workspaces are available to approved organizations. Contact the team
              for access.
            </p>
          </div>
        </section>

        {/* Design priorities */}
        <section aria-labelledby="priorities-title" className="border-y border-slate-300 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-primary-700">Design priorities</p>
              <h2 id="priorities-title" className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Designed around how teams work in Kenya.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                These are design priorities, not promises of live capabilities.
              </p>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {PRIORITIES.map((priority) => (
                <div key={priority.title} className="rounded-xl border border-slate-300 bg-background p-4">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary-50 text-primary-700">
                    <priority.icon className="h-4 w-4" aria-hidden />
                  </span>
                  <h3 className="mt-3 text-sm font-bold text-slate-900">{priority.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{priority.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Get started */}
        <section id="contact" aria-labelledby="contact-title" className="scroll-mt-24">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2 lg:items-center lg:gap-12 lg:py-20">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-primary-700">Get started</p>
              <h2 id="contact-title" className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Start using LPGINTELLIGENCE.
              </h2>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base">
                Create a vendor workspace in minutes, or sign in to an existing account.
                Additional roles are available to approved users.
              </p>
              <ul className="mt-5 space-y-2 text-sm text-slate-600">
                <li className="flex items-center gap-2">
                  <Store className="h-4 w-4 text-primary-600" aria-hidden />
                  Set up your shop and brands
                </li>
                <li className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-primary-600" aria-hidden />
                  Order stock and follow deliveries
                </li>
                <li className="flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-primary-600" aria-hidden />
                  Keep balances and records in one place
                </li>
              </ul>
            </div>
            <div className="rounded-xl border border-slate-300 bg-white p-5 shadow-card">
              <h3 className="text-base font-bold text-slate-900">Ready when you are</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                Start with the vendor app. If you already have an account, sign in to your
                workspace.
              </p>
              <div className="mt-4 space-y-2">
                <Link
                  href="/vendor/onboarding"
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 text-sm font-semibold text-white hover:bg-primary-700"
                >
                  Get started
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link
                  href="/dashboard"
                  className="flex min-h-[48px] w-full items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Sign in
                </Link>
              </div>
              <p className="mt-3 text-[11px] text-slate-500">
                Need access for a customer, driver, brand, depot, plant or regulator?{' '}
                <a
                  href="mailto:support@lpgdel.com"
                  className="font-semibold text-primary-700 hover:underline"
                >
                  Email the team
                </a>
                .
              </p>
            </div>
          </div>
        </section>

        {/* FAQs */}
        <section id="faqs" aria-labelledby="faqs-title" className="scroll-mt-24 border-y border-slate-300 bg-white">
          <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
            <div className="text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-primary-700">FAQs</p>
              <h2 id="faqs-title" className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Questions, answered plainly.
              </h2>
            </div>
            <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-300 bg-white">
              {FAQS.map((faq) => (
                <details key={faq.q} className="group">
                  <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                    {faq.q}
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 group-open:bg-primary-50 group-open:text-primary-700">
                      <span className="text-base leading-none group-open:hidden" aria-hidden>+</span>
                      <span className="hidden text-base leading-none group-open:block" aria-hidden>−</span>
                    </span>
                  </summary>
                  <p className="px-4 pb-4 text-sm leading-relaxed text-slate-600">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section aria-labelledby="closing-title" className="bg-primary-700">
          <div className="mx-auto max-w-4xl px-4 py-12 text-center sm:px-6 sm:py-16">
            <h2 id="closing-title" className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Start using LPGINTELLIGENCE today.
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-primary-100 sm:text-base">
              Create a vendor workspace, or sign in to an existing account.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <Link
                href="/vendor/onboarding"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-accent-500 px-5 text-sm font-bold text-slate-900 hover:bg-accent-400"
              >
                Get started
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex min-h-[48px] items-center rounded-lg border border-white/30 px-5 text-sm font-semibold text-white hover:bg-white/10"
              >
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary-600 text-white">
                  <Flame className="h-4 w-4" aria-hidden />
                </span>
                <span className="text-sm font-extrabold tracking-tight text-slate-900">
                  LPGINTELLIGENCE
                </span>
              </div>
              <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-500">
                LPG distribution coordination for Kenya. Start with the vendor app.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Product</h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                <li><a href="#how-it-works" className="text-slate-600 hover:text-slate-900">How it works</a></li>
                <li><a href="#platforms" className="text-slate-600 hover:text-slate-900">Platforms</a></li>
                <li><a href="#faqs" className="text-slate-600 hover:text-slate-900">FAQs</a></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Business</h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                <li><Link href="/vendor/onboarding" className="text-slate-600 hover:text-slate-900">Vendors</Link></li>
                <li><a href="#platforms" className="text-slate-600 hover:text-slate-900">Distribution teams</a></li>
                <li><a href="mailto:brands@lpgdel.com" className="text-slate-600 hover:text-slate-900">Brand and plant teams</a></li>
                <li><a href="mailto:support@lpgdel.com" className="text-slate-600 hover:text-slate-900">Authorized access enquiries</a></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Legal</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Privacy and terms will be published before production collection. No placeholder
                legal links are shown.
              </p>
            </div>
          </div>

          <div className="mt-8 border-t border-slate-200 pt-4 text-xs text-slate-500">
            © 2026 LPGINTELLIGENCE. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
