'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useMutation } from '@apollo/client';
import {
  BadgeCheck,
  Bell,
  Building2,
  ChevronRight,
  Globe,
  HelpCircle,
  Loader2,
  LogOut,
  MessageCircle,
  Phone,
  RefreshCw,
  Store,
} from 'lucide-react';
import { MobileHeader } from '@/components/mobile/MobileHeader';
import { InstallAppCard } from '@/components/pwa/InstallAppCard';
import { formatPhone } from '@/lib/format';
import { usePortalData } from '@/lib/data/DataProvider';
import {
  SET_VENDOR_DEPOT_MUTATION,
  VENDOR_LIVE_QUERY,
} from '@/lib/data/vendor-live';
import { useAppMode } from '@/components/mode/AppModeProvider';
import { cn } from '@/lib/cn';

export default function VendorProfilePage() {
  const { vendor } = usePortalData().data;
  const { mode } = useAppMode();
  const [notifications, setNotifications] = useState(true);
  const [language, setLanguage] = useState<'EN' | 'SW'>('EN');

  return (
    <div>
      <MobileHeader title="Profile" subtitle="Shop, settings and support" />

      <div className="space-y-4 px-4 py-4">
        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-card">
          <div className="flex items-center gap-3">
            <span className="grid h-14 w-14 place-items-center rounded-xl bg-primary-600 text-xl font-extrabold text-white">
              {vendor.name
                .split(' ')
                .map((w) => w[0])
                .slice(0, 2)
                .join('')}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-base font-bold text-slate-900">{vendor.name}</p>
              <p className="flex items-center gap-1 text-xs text-slate-500">
                <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
                Verified vendor · {vendor.shopType}
              </p>
            </div>
            {mode === 'live' ? (
              <a
                href="mailto:support@lpgdel.com"
                className="min-h-[36px] rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Request change
              </a>
            ) : (
              <Link
                href="/vendor/onboarding"
                className="min-h-[36px] rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Edit
              </Link>
            )}
          </div>
          <dl className="mt-4 space-y-2 text-xs">
            <Row icon={Store} label="Shop" value={`${vendor.location}, ${vendor.county}`} />
            <Row icon={Phone} label="Phone" value={formatPhone(vendor.phone)} />
            <Row icon={BadgeCheck} label="Registration" value={vendor.kraPin || 'Not recorded'} />
          </dl>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {vendor.brandsCarried.map((b) => (
              <span key={b} className="rounded-full bg-primary-50 px-2.5 py-0.5 text-[11px] font-medium text-primary-700 ring-1 ring-inset ring-primary-200">
                {b}
              </span>
            ))}
          </div>
        </section>

        <VendorDepotCard depot={vendor.depot} editable={mode === 'live'} />

        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-card">
          <h2 className="border-b border-slate-100 px-4 py-2.5 text-sm font-bold text-slate-900">Settings</h2>
          <div className="divide-y divide-slate-50">
            <div className="flex items-center gap-3 px-4 py-3">
              <Bell className="h-4 w-4 text-slate-400" aria-hidden />
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-800">Notifications</p>
                <p className="text-[11px] text-slate-500">Order and delivery SMS alerts</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={notifications}
                aria-label="Toggle notifications"
                onClick={() => setNotifications((v) => !v)}
                className={cn(
                  'relative h-6 w-11 rounded-full transition-colors',
                  notifications ? 'bg-primary-600' : 'bg-slate-300',
                )}
              >
                <span
                  className={cn(
                    'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all',
                    notifications ? 'left-[22px]' : 'left-0.5',
                  )}
                  aria-hidden
                />
              </button>
            </div>

            <div className="flex items-center gap-3 px-4 py-3">
              <Globe className="h-4 w-4 text-slate-400" aria-hidden />
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-800">Language</p>
                <p className="text-[11px] text-slate-500">English / Kiswahili</p>
              </div>
              <div className="flex rounded-lg bg-slate-100 p-0.5">
                {(['EN', 'SW'] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLanguage(l)}
                    aria-pressed={language === l}
                    className={cn(
                      'min-h-[32px] rounded-md px-3 text-xs font-semibold',
                      language === l ? 'bg-white text-primary-700 shadow-card' : 'text-slate-500',
                    )}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-card">
          <h2 className="border-b border-slate-100 px-4 py-2.5 text-sm font-bold text-slate-900">Install & sync</h2>
          <div className="divide-y divide-slate-50">
            <InstallAppCard role="vendor" compact />
            <Link href="/vendor/install" className="flex min-h-[44px] items-center gap-3 px-4 py-2.5 hover:bg-slate-50">
              <span className="text-[11px] font-medium text-slate-600">Device instructions</span>
              <ChevronRight className="ml-auto h-4 w-4 text-slate-300" aria-hidden />
            </Link>
            <div className="flex items-center gap-3 px-4 py-3">
              <RefreshCw className="h-4 w-4 text-slate-400" aria-hidden />
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-800">Sync queue</p>
                <p className="text-[11px] text-slate-500">0 pending changes · last sync 09:42 EAT</p>
              </div>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                Synced
              </span>
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-card">
          <h2 className="border-b border-slate-100 px-4 py-2.5 text-sm font-bold text-slate-900">Support & help</h2>
          <div className="divide-y divide-slate-50">
            <SupportRow href="https://wa.me/254700000000" icon={MessageCircle} label="Chat on WhatsApp" hint="Weekdays 7am – 8pm" />
            <SupportRow href="tel:+254700000000" icon={Phone} label="Call support" hint="+254 700 000 000" />
            <SupportRow href="/vendor/scanner" icon={HelpCircle} label="How to scan cylinders" hint="30-second guide" />
          </div>
        </section>

        <Link
          href="/platforms"
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <LogOut className="h-4 w-4" aria-hidden />
          Switch platform
        </Link>

        <p className="pb-2 text-center text-[11px] text-slate-400">
          LPGINTEL Vendor · v1.0.0
        </p>
      </div>
    </div>
  );
}

function VendorDepotCard({
  depot,
  editable,
}: {
  depot: {
    id: string;
    businessName: string;
    registrationNumber: string;
  } | null;
  editable: boolean;
}) {
  const [number, setNumber] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [setDepot, { loading }] = useMutation(SET_VENDOR_DEPOT_MUTATION, {
    refetchQueries: [{ query: VENDOR_LIVE_QUERY }],
    awaitRefetchQueries: true,
  });

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const registrationNumber = number.trim();
    if (!registrationNumber) {
      return setError('Enter your depot registration number.');
    }

    try {
      await setDepot({ variables: { depotRegistrationNumber: registrationNumber } });
      setNumber('');
      setNotice('Depot linked to your shop.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not link depot.');
    }
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-card">
      <div className="flex items-center gap-2">
        <Building2 className="h-4 w-4 text-primary-600" aria-hidden />
        <h2 className="text-sm font-bold text-slate-900">Supply depot</h2>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">
        {depot
          ? `${depot.businessName} · ${depot.registrationNumber}`
          : 'No depot linked yet. Enter the registration number for the depot that supplies your shop.'}
      </p>

      {error ? (
        <p
          role="alert"
          className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-inset ring-rose-200"
        >
          {error}
        </p>
      ) : null}
      {notice ? (
        <p
          role="status"
          className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800 ring-1 ring-inset ring-emerald-200"
        >
          {notice}
        </p>
      ) : null}

      {editable ? (
        <form onSubmit={submit} className="mt-3">
          <label
            htmlFor="vendorDepotRegistrationNumber"
            className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Depot registration number
          </label>
          <input
            id="vendorDepotRegistrationNumber"
            value={number}
            onChange={(event) => setNumber(event.target.value)}
            placeholder="DREG-000001"
            className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-primary-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : null}
            {loading ? 'Saving…' : depot ? 'Change depot' : 'Link depot'}
          </button>
        </form>
      ) : null}
    </section>
  );
}

function Row({ icon: Icon, label, value }: { icon: typeof Store; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
      <dt className="w-16 shrink-0 text-slate-500">{label}</dt>
      <dd className="min-w-0 flex-1 font-medium text-slate-800">{value}</dd>
    </div>
  );
}

function SupportRow({
  href,
  icon: Icon,
  label,
  hint,
}: {
  href: string;
  icon: typeof MessageCircle;
  label: string;
  hint: string;
}) {
  return (
    <Link href={href} className="flex min-h-[52px] items-center gap-3 px-4 py-3 hover:bg-slate-50">
      <Icon className="h-4 w-4 text-slate-400" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-800">{label}</p>
        <p className="text-[11px] text-slate-500">{hint}</p>
      </div>
      <ChevronRight className="h-4 w-4 text-slate-300" aria-hidden />
    </Link>
  );
}
