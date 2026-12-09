import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Flame, RotateCcw, ShieldCheck, Smartphone, Store, Truck } from 'lucide-react';
import { DemoSignIn } from '@/components/auth/DemoSignIn';
import { fetchDemoAccounts } from '@/lib/auth-server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Demo experience',
  description: 'Explore fictional LPGINTELLIGENCE demo accounts and sample workspaces.',
};

const DEMO_FLOWS = [
  { step: '01', title: 'Place an order', body: 'A vendor prepares a stock request with full and empty cylinders.' },
  { step: '02', title: 'Dispatch delivery', body: 'A depot accepts the order, assigns a driver and publishes a route.' },
  { step: '03', title: 'Record delivery', body: 'The driver completes stops, records exceptions and returns empties.' },
  { step: '04', title: 'Review operations', body: 'Brand, plant, EPRA and admin views trace the same demo records.' },
];

const PREVIEWS = [
  {
    href: '/api/demo/enter?next=/customer/onboarding',
    title: 'Customer app',
    description: 'Browse brands, cylinder sizes and a sample refill request.',
    icon: Smartphone,
  },
  {
    href: '/api/demo/enter?next=/vendor/onboarding',
    title: 'Vendor PWA',
    description: 'Explore the demo vendor app, or sign in for the live vendor workspace.',
    icon: Store,
  },
  {
    href: '/api/demo/enter?next=/distributor/routes',
    title: 'Distributor PWA',
    description: 'Follow sample routes, stops and delivery records.',
    icon: Truck,
  },
];

export default async function DemoPage() {
  const accounts = await fetchDemoAccounts();

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-amber-300 bg-amber-100">
        <div className="mx-auto flex min-h-[68px] max-w-5xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary-600 text-white shadow-card">
            <Flame className="h-5 w-5" aria-hidden />
          </span>
          <div className="leading-tight">
            <p className="flex items-center gap-2 text-sm font-bold tracking-tight text-slate-900">
              LPGINTELLIGENCE
              <span className="rounded-full bg-amber-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                Demo
              </span>
            </p>
            <p className="text-[11px] text-amber-900">
              Fictional sample data · no real users, payments or operations
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/dashboard"
              className="inline-flex min-h-[40px] items-center rounded-lg bg-amber-900 px-3 text-xs font-bold text-white hover:bg-amber-950"
            >
              Live sign-in
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-[40px] items-center rounded-lg border border-amber-400 bg-white/70 px-3 text-xs font-semibold text-amber-900 hover:bg-white"
            >
              Back to landing
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <section className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-300">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
            Demo experience
          </p>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Explore the product with sample accounts
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Every account below uses fictional Kenyan LPG records. Demo actions never
            contact real users, payment providers or production operations.
          </p>
        </section>

        <section className="mt-5 grid gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 sm:grid-cols-3">
          <div className="flex gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden />
            <div>
              <p className="text-xs font-bold text-amber-950">Safe to explore</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-amber-900">
                Orders, dispatch, inspections, reports and payment simulations stay in the demo store.
              </p>
            </div>
          </div>
          <div className="flex gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden />
            <div>
              <p className="text-xs font-bold text-amber-950">No real-world effects</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-amber-900">
                No M-Pesa prompts, SMS, emails or production API writes are triggered.
              </p>
            </div>
          </div>
          <div className="flex gap-2.5">
            <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden />
            <div>
              <p className="text-xs font-bold text-amber-950">Reset anytime</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-amber-900">
                Use Reset demo inside a workspace to restore canonical sample records.
              </p>
            </div>
          </div>
        </section>

        <section className="mt-6">
          {accounts.length > 0 ? (
            <DemoSignIn accounts={accounts} />
          ) : (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-5">
              <h2 className="text-sm font-bold text-amber-950">
                Demo accounts are not enabled in this deployment
              </h2>
              <p className="mt-1 text-sm text-amber-900">
                This environment has demo mode disabled. Use the live sign-in instead.
              </p>
              <Link
                href="/dashboard"
                className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-900 px-3 text-xs font-bold text-white hover:bg-amber-950"
              >
                Go to live sign-in
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
          )}
        </section>

        <section className="mt-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Try the end-to-end demo flow</h2>
              <p className="mt-1 text-xs text-slate-500">
                Follow one coherent sample dataset across the customer, vendor and operations apps.
              </p>
            </div>
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-900 ring-1 ring-inset ring-amber-300">
              Sample data only
            </span>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DEMO_FLOWS.map((flow) => (
              <div key={flow.step} className="rounded-xl border border-slate-300 bg-white p-4 shadow-card">
                <span className="text-xs font-extrabold text-primary-600">{flow.step}</span>
                <h3 className="mt-1 text-sm font-bold text-slate-900">{flow.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{flow.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-sm font-bold text-slate-900">Demo app previews</h2>
          <p className="mt-1 text-xs text-slate-500">
            These previews contain fictional records only. The vendor app also has a live
            signed-in mode; other live surfaces still show an honest “not connected” state.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {PREVIEWS.map((preview) => {
              const Icon = preview.icon;
              return (
                <Link
                  key={preview.href}
                  href={preview.href}
                  className="group rounded-xl border border-slate-300 bg-white p-4 shadow-card hover:border-primary-400"
                >
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary-50 text-primary-700">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="mt-3 text-sm font-bold text-slate-900 group-hover:text-primary-700">
                    {preview.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {preview.description}
                  </p>
                </Link>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-slate-500">
            Module coverage: RetailConnect (vendor), DistributorOS (distributor),
            CylinderControl, ComplianceDesk, Filling Plant App and Super Admin (management
            workspaces). Data &amp; Intelligence is planned.
          </p>
        </section>
      </main>
    </div>
  );
}
