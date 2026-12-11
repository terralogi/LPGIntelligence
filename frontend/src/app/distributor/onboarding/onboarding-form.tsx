'use client';

import { useState } from 'react';
import { gql, useMutation } from '@apollo/client';
import {
  Building2,
  Check,
  ChevronLeft,
  Flame,
  MapPin,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { cn } from '@/lib/cn';

const STEPS = ['Welcome', 'Account', 'Details'];

const REGISTER_DRIVER_MUTATION = gql`
  mutation RegisterDriver(
    $username: String!
    $password: String!
    $email: String!
    $fullName: String!
    $phoneNumber: String!
    $licenceNumber: String!
    $acceptTerms: Boolean!
  ) {
    registerDriver(
      username: $username
      password: $password
      email: $email
      fullName: $fullName
      phoneNumber: $phoneNumber
      licenceNumber: $licenceNumber
      acceptTerms: $acceptTerms
    ) {
      ok
      driver {
        id
        fullName
        isApproved
      }
    }
  }
`;

function toKenyanPhone(value: string) {
  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('254')) return `+${digits}`;
  if (digits.startsWith('0')) return `+254${digits.slice(1)}`;
  return `+254${digits}`;
}

function isValidKenyanPhone(value: string) {
  return /^\+254[17]\d{8}$/.test(toKenyanPhone(value));
}

export function DistributorOnboardingForm({ signedIn }: { signedIn: boolean }) {
  const [registerDriver, { loading: submitting }] = useMutation(
    REGISTER_DRIVER_MUTATION,
  );
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [licenceNumber, setLicenceNumber] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const username = email.trim().toLowerCase();
    try {
      await registerDriver({
        variables: {
          username,
          password,
          email: username,
          fullName: fullName.trim(),
          phoneNumber: toKenyanPhone(phone),
          licenceNumber: licenceNumber.trim(),
          acceptTerms: acceptedTerms,
        },
      });

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error ?? 'Account created, but sign-in failed.');
      }
      window.location.assign('/distributor/profile');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Driver registration failed.',
      );
    }
  }

  function next() {
    setError(null);
    if (step === 1) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return setError('Enter a valid email address.');
      }
      if (password.length < 8) {
        return setError('Use a password with at least 8 characters.');
      }
      if (!isValidKenyanPhone(phone)) {
        return setError(
          'Enter a valid Kenyan phone number (e.g. 0712345678 or +254712345678).',
        );
      }
    }
    if (step === 2) {
      if (!fullName.trim()) return setError('Enter the driver’s full name.');
      if (!licenceNumber.trim()) {
        return setError('Enter the driving licence number.');
      }
      if (!acceptedTerms) {
        return setError('Accept the terms to create your driver account.');
      }
      void submit();
      return;
    }
    setStep((current) => Math.min(2, current + 1));
  }

  function back() {
    setError(null);
    if (step === 0) return;
    setStep((current) => Math.max(0, current - 1));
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
            <p className="text-sm font-bold">LPGINTEL</p>
            <p className="text-[11px] text-primary-100">Driver setup · Kenya</p>
          </div>
        </div>
        <p className="mt-5 text-[11px] font-semibold uppercase tracking-wider text-primary-200">
          Step {step + 1} of {STEPS.length} · {STEPS[step]}
        </p>
        <div className="mt-2 flex gap-1.5" aria-hidden>
          {STEPS.map((label, index) => (
            <span
              key={label}
              className={cn(
                'h-1 flex-1 rounded-full',
                index <= step ? 'bg-accent-400' : 'bg-white/20',
              )}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-1 flex-col px-5 py-6">
        {error ? (
          <p
            role="alert"
            className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 ring-1 ring-inset ring-rose-200"
          >
            {error}
          </p>
        ) : null}

        {step === 0 ? (
          <div className="flex flex-1 flex-col">
            <div className="relative grid place-items-center rounded-xl bg-primary-50 py-10">
              <div className="absolute inset-0 rounded-xl bg-primary-100/50" />
              <div className="relative grid h-24 w-24 place-items-center rounded-full bg-white shadow-float">
                <Truck className="h-12 w-12 text-accent-500" aria-hidden />
              </div>
              <span className="relative mt-3 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-primary-700 shadow-card">
                Depot · Vendor · Plant
              </span>
            </div>
            <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-slate-900">
              Move cylinders for your depot.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Join your depot, receive assigned trips and record every cylinder
              movement between the depot, vendors and filling plants.
            </p>
            <ul className="mt-4 space-y-2">
              {[
                { icon: MapPin, text: 'Depot → vendor deliveries' },
                { icon: Truck, text: 'Vendor → depot empty returns' },
                { icon: Building2, text: 'Depot ↔ plant refill runs' },
              ].map((row) => (
                <li
                  key={row.text}
                  className="flex items-center gap-2.5 text-sm text-slate-700"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary-50 text-primary-700">
                    <row.icon className="h-4 w-4" aria-hidden />
                  </span>
                  {row.text}
                </li>
              ))}
            </ul>
            {!signedIn ? (
              <p className="mt-5 text-center text-xs text-slate-500">
                Already registered?{' '}
                <a
                  href="/distributor/signin"
                  className="font-semibold text-primary-700 underline"
                >
                  Sign in to your driver account
                </a>
              </p>
            ) : null}
          </div>
        ) : null}

        {step === 1 ? (
          <div className="flex flex-1 flex-col">
            <h1 className="text-xl font-bold text-slate-900">Create your account</h1>
            <p className="mt-1 text-sm text-slate-500">
              This email and password sign you in to the driver app.
            </p>
            <Field
              id="email"
              label="Email address"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="driver@yourdepot.co.ke"
            />
            <Field
              id="password"
              label="Password"
              type="password"
              value={password}
              onChange={setPassword}
              placeholder="At least 8 characters"
            />
            <label
              htmlFor="phone"
              className="mt-4 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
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
                onChange={(event) => setPhone(event.target.value)}
                placeholder="712 345 678"
                className="min-h-[48px] w-full rounded-r-lg px-3 outline-none"
              />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              Phone verification is recorded as pending until SMS verification is
              enabled.
            </p>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="flex flex-1 flex-col">
            <h1 className="text-xl font-bold text-slate-900">Your details</h1>
            <p className="mt-1 text-sm text-slate-500">
              Add your name and licence. You will link your depot from your
              profile after creating the account.
            </p>
            <Field
              id="fullName"
              label="Full name"
              value={fullName}
              onChange={setFullName}
              placeholder="Driver full name"
            />
            <Field
              id="licenceNumber"
              label="Driving licence number"
              value={licenceNumber}
              onChange={setLicenceNumber}
              placeholder="DL-123456"
            />
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-primary-50 px-3 py-2.5 text-primary-800 ring-1 ring-inset ring-primary-200">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <p className="text-xs leading-relaxed">
                After signing up, enter your depot registration number in your
                profile. Your depot then reviews the account before trips are
                assigned.
              </p>
            </div>
            <label className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-slate-600">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(event) => setAcceptedTerms(event.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300"
              />
              <span>
                I accept the LPGINTEL driver terms and EPRA data rules.
              </span>
            </label>
          </div>
        ) : null}

        <div className="mt-auto pt-6">
          <button
            type="button"
            onClick={next}
            disabled={submitting}
            className="min-h-[52px] w-full rounded-lg bg-accent-500 text-sm font-bold text-slate-900 shadow-card hover:bg-accent-400 disabled:opacity-60"
          >
            {step === 0
              ? 'Get started'
              : step === 2
                ? submitting
                  ? 'Creating driver account…'
                  : 'Create driver account'
                : 'Continue'}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400">
            <Check className="h-3.5 w-3.5" aria-hidden />
            Driver accounts are approved by the depot.
          </p>
        </div>
      </div>
    </div>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: 'text' | 'email' | 'password';
}) {
  return (
    <div className="mt-4">
      <label
        htmlFor={id}
        className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
      >
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="mt-1 min-h-[48px] w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-primary-500"
      />
    </div>
  );
}
