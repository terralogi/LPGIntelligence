'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  ChevronLeft,
  Flame,
  LocateFixed,
  MessageSquare,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react';
import { usePortalData } from '@/lib/data/DataProvider';
import { useAppMode } from '@/components/mode/AppModeProvider';
import { cn } from '@/lib/cn';

const STEPS = ['Welcome', 'Verify phone', 'Shop setup', 'Brands'];

export default function VendorOnboardingPage() {
  const { brands } = usePortalData().data;
  const { mode } = useAppMode();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [shopName, setShopName] = useState('');
  const [gps, setGps] = useState('');
  const [kraPin, setKraPin] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  function next() {
    setError(null);
    if (step === 1) {
      if (!otpSent) return setError('Request your one-time code first.');
      if (otp.replace(/\D/g, '').length !== 6) return setError('Enter the 6-digit code sent by SMS.');
    }
    if (step === 2) {
      if (!shopName.trim()) return setError('Enter your shop name.');
      if (!gps) return setError('Capture your shop GPS location.');
    }
    if (step === 3) {
      if (selected.length === 0) return setError('Select at least one brand you sell.');
      router.push('/vendor/home');
      return;
    }
    setStep((s) => Math.min(3, s + 1));
  }

  function back() {
    setError(null);
    if (step === 0) return;
    setStep((s) => Math.max(0, s - 1));
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <div className="bg-primary-700 px-5 pb-6 pt-5 text-white">
        <div className="flex items-center gap-2">
          {step > 0 ? (
            <button
              type="button"
              onClick={back}
              aria-label="Go back"
              className="-ml-1 grid h-10 w-10 place-items-center rounded-lg hover:bg-white/10"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </button>
          ) : (
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/15">
              <Flame className="h-5 w-5" aria-hidden />
            </span>
          )}
          <div>
            <p className="text-sm font-bold">LPGINTELLIGENCE</p>
            <p className="text-[11px] text-primary-100">Vendor setup · Kenya</p>
          </div>
          <span className="ml-auto text-xs font-medium text-primary-100">
            {step + 1}/4
          </span>
        </div>
        <div className="mt-4 flex gap-1.5" aria-hidden>
          {STEPS.map((s, i) => (
            <span
              key={s}
              className={cn(
                'h-1 flex-1 rounded-full',
                i <= step ? 'bg-accent-400' : 'bg-white/20',
              )}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-1 flex-col px-5 py-6">
        {mode === 'live' ? (
          <div className="mb-4 rounded-lg bg-amber-50 px-3 py-2.5 text-xs text-amber-900 ring-1 ring-inset ring-amber-200">
            Profile editing is not enabled in this workspace. Contact support to update your vendor details.
          </div>
        ) : null}

        {step === 0 ? (
          <div className="flex flex-1 flex-col">
            <div className="relative grid place-items-center rounded-xl bg-primary-50 py-10">
              <div className="absolute inset-0 rounded-xl bg-primary-100/50" />
              <div className="relative grid h-24 w-24 place-items-center rounded-full bg-white shadow-float">
                <Flame className="h-12 w-12 text-accent-500" aria-hidden />
              </div>
              <span className="relative mt-3 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-primary-700 shadow-card">
                Stock · Deliver · Grow
              </span>
            </div>
            <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-slate-900">
              Sell more gas. Never run dry.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Order from Total, Rubis, Shell, K-Gas and more. Track every cylinder, collect
              empties and pay with M-Pesa — all from your phone.
            </p>
            <ul className="mt-4 space-y-2">
              {[
                { icon: Store, text: 'One shop account, all your brands' },
                { icon: Truck, text: 'Same-day delivery you can track' },
                { icon: ShieldCheck, text: 'EPRA-compliant cylinder records' },
              ].map((row) => (
                <li key={row.text} className="flex items-center gap-2.5 text-sm text-slate-700">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary-50 text-primary-700">
                    <row.icon className="h-4 w-4" aria-hidden />
                  </span>
                  {row.text}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="flex flex-1 flex-col">
            <h1 className="text-xl font-bold text-slate-900">Verify your phone</h1>
            <p className="mt-1 text-sm text-slate-500">
              We&apos;ll text a 6-digit code. Kenyan numbers only (+254).
            </p>
            <label htmlFor="phone" className="mt-5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Phone number
            </label>
            <div className="mt-1 flex items-center rounded-lg border border-slate-200 bg-white focus-within:border-primary-500">
              <span className="border-r border-slate-200 px-3 py-3 text-sm font-medium text-slate-500">
                +254
              </span>
              <input
                id="phone"
                inputMode="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setOtpSent(false);
                }}
                placeholder="712 345 678"
                className="min-h-[48px] w-full rounded-r-lg px-3 outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setError(null);
                if (phone.replace(/\D/g, '').length < 9) {
                  setError('Enter a valid 9-digit Kenyan mobile number.');
                  return;
                }
                setOtpSent(true);
              }}
              className="mt-3 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-primary-600 text-sm font-semibold text-white hover:bg-primary-700"
            >
              <MessageSquare className="h-4 w-4" aria-hidden />
              {otpSent ? 'Resend code' : 'Send one-time code'}
            </button>

            {otpSent ? (
              <div className="mt-5">
                <label htmlFor="otp" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  One-time code
                </label>
                <input
                  id="otp"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="min-h-[52px] w-full rounded-lg border border-slate-200 px-3 text-center text-xl font-bold tracking-[0.5em] tabular-nums outline-none focus:border-primary-500"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  {mode === 'live'
                    ? 'Any 6 digits are accepted in this workspace.'
                    : 'Demo mode: any 6 digits work.'}
                </p>
              </div>
            ) : null}
          </div>
        ) : null}

        {step === 2 ? (
          <div className="flex flex-1 flex-col">
            <h1 className="text-xl font-bold text-slate-900">Set up your shop</h1>
            <p className="mt-1 text-sm text-slate-500">
              This helps distributors find you and keeps EPRA records accurate.
            </p>
            <label htmlFor="shop" className="mt-5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Shop name
            </label>
            <input
              id="shop"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="e.g. Wanjiku Gas Point"
              className="mt-1 min-h-[48px] w-full rounded-lg border border-slate-200 px-3 outline-none focus:border-primary-500"
            />

            <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              GPS location
            </label>
            <button
              type="button"
              onClick={() => setGps('Karen, Nairobi · -1.3192, 36.7073')}
              className={cn(
                'mt-1 flex min-h-[48px] w-full items-center gap-2 rounded-lg border px-3 text-left text-sm',
                gps
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
              )}
            >
              <LocateFixed className="h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 truncate">
                {gps || 'Tap to capture your current location'}
              </span>
              {gps ? <Check className="h-4 w-4 shrink-0" aria-hidden /> : null}
            </button>

            <label htmlFor="kra" className="mt-4 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              KRA PIN
            </label>
            <input
              id="kra"
              value={kraPin}
              onChange={(e) => setKraPin(e.target.value.toUpperCase())}
              placeholder="P051234567X"
              className="mt-1 min-h-[48px] w-full rounded-lg border border-slate-200 px-3 font-mono text-sm outline-none focus:border-primary-500"
            />
          </div>
        ) : null}

        {step === 3 ? (
          <div className="flex flex-1 flex-col">
            <h1 className="text-xl font-bold text-slate-900">Which brands do you sell?</h1>
            <p className="mt-1 text-sm text-slate-500">
              Pick all that apply. You can add more later in your profile.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {brands.map((brand) => {
                const active = selected.includes(brand.id);
                return (
                  <button
                    key={brand.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setSelected((prev) =>
                        prev.includes(brand.id)
                          ? prev.filter((id) => id !== brand.id)
                          : [...prev, brand.id],
                      )
                    }
                    className={cn(
                      'flex min-h-[72px] flex-col items-start justify-between rounded-lg border p-3 text-left transition-colors',
                      active
                        ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-200'
                        : 'border-slate-200 bg-white hover:bg-slate-50',
                    )}
                  >
                    <span className="flex w-full items-center justify-between">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: brand.color }}
                        aria-hidden
                      />
                      {active ? (
                        <span className="grid h-5 w-5 place-items-center rounded-full bg-primary-600 text-white">
                          <Check className="h-3 w-3" aria-hidden />
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-2 text-xs font-semibold text-slate-900">{brand.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 ring-1 ring-inset ring-rose-200">
            {error}
          </p>
        ) : null}

        <div className="mt-auto pt-6">
          <button
            type="button"
            onClick={next}
            className="min-h-[52px] w-full rounded-lg bg-accent-500 text-sm font-bold text-slate-900 shadow-card hover:bg-accent-400"
          >
            {step === 0 ? 'Get started' : step === 3 ? 'Finish setup' : 'Continue'}
          </button>
          {step === 0 ? (
            <p className="mt-3 text-center text-[11px] text-slate-400">
              By continuing you agree to the LPGINTELLIGENCE terms and EPRA data rules.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
