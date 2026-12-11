'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { gql, useMutation } from '@apollo/client';
import {
  Building2,
  Check,
  ChevronLeft,
  Flame,
  MapPin,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/cn';

const STEPS = ['Welcome', 'Account', 'Company', 'Fleet'];

const REGISTER_DISTRIBUTOR_MUTATION = gql`
  mutation RegisterDistributor(
    $username: String!
    $password: String!
    $email: String!
    $businessName: String!
    $registrationNumber: String!
    $licenseNumber: String!
    $phoneNumber: String!
    $warehouseAddress: String!
    $city: String!
    $county: String!
    $fleetSize: Int!
    $warehouseCapacity: Int!
    $acceptTerms: Boolean!
  ) {
    registerDistributor(
      username: $username
      password: $password
      email: $email
      businessName: $businessName
      registrationNumber: $registrationNumber
      licenseNumber: $licenseNumber
      phoneNumber: $phoneNumber
      warehouseAddress: $warehouseAddress
      city: $city
      county: $county
      fleetSize: $fleetSize
      warehouseCapacity: $warehouseCapacity
      acceptTerms: $acceptTerms
    ) {
      ok
      distributor {
        id
        businessName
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

export default function DistributorOnboardingPage() {
  const router = useRouter();
  const [registerDistributor, { loading: submitting }] = useMutation(
    REGISTER_DISTRIBUTOR_MUTATION,
  );
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [warehouseAddress, setWarehouseAddress] = useState('');
  const [city, setCity] = useState('');
  const [county, setCounty] = useState('');
  const [fleetSize, setFleetSize] = useState('1');
  const [warehouseCapacity, setWarehouseCapacity] = useState('500');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const username = email.trim().toLowerCase();
    try {
      await registerDistributor({
        variables: {
          username,
          password,
          email: username,
          businessName: businessName.trim(),
          registrationNumber: registrationNumber.trim(),
          licenseNumber: licenseNumber.trim(),
          phoneNumber: toKenyanPhone(phone),
          warehouseAddress: warehouseAddress.trim(),
          city: city.trim(),
          county: county.trim(),
          fleetSize: Number(fleetSize),
          warehouseCapacity: Number(warehouseCapacity),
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
      window.location.assign('/distributor/pending');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Distributor registration failed.',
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
      if (phone.replace(/\D/g, '').length < 9) {
        return setError('Enter a valid 9-digit Kenyan mobile number.');
      }
    }
    if (step === 2) {
      if (
        !businessName.trim() ||
        !registrationNumber.trim() ||
        !licenseNumber.trim() ||
        !warehouseAddress.trim() ||
        !city.trim() ||
        !county.trim()
      ) {
        return setError('Complete the company and warehouse details.');
      }
    }
    if (step === 3) {
      if (Number(fleetSize) < 1) return setError('Fleet size must be at least 1.');
      if (Number(warehouseCapacity) < 1) {
        return setError('Warehouse capacity must be at least 1 cylinder.');
      }
      if (!acceptedTerms) {
        return setError('Accept the terms to create your distributor account.');
      }
      void submit();
      return;
    }
    setStep((current) => Math.min(3, current + 1));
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
            <p className="text-sm font-bold">LPGINTELLIGENCE</p>
            <p className="text-[11px] text-primary-100">Distributor setup · Kenya</p>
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
        {step === 0 ? (
          <div className="flex flex-1 flex-col">
            <div className="relative grid place-items-center rounded-xl bg-primary-50 py-10">
              <div className="absolute inset-0 rounded-xl bg-primary-100/50" />
              <div className="relative grid h-24 w-24 place-items-center rounded-full bg-white shadow-float">
                <Truck className="h-12 w-12 text-accent-500" aria-hidden />
              </div>
              <span className="relative mt-3 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-primary-700 shadow-card">
                Route · Deliver · Reconcile
              </span>
            </div>
            <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-slate-900">
              Run every delivery route with confidence.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Manage depot stock, assign drivers, follow optimised routes and reconcile
              full and empty cylinders at the end of each day.
            </p>
            <ul className="mt-4 space-y-2">
              {[
                { icon: MapPin, text: 'Optimised multi-stop routes' },
                { icon: Truck, text: 'Truck and depot stock in one place' },
                { icon: ShieldCheck, text: 'Proof of delivery and reconciliation' },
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
          </div>
        ) : null}

        {step === 1 ? (
          <div className="flex flex-1 flex-col">
            <h1 className="text-xl font-bold text-slate-900">Create your account</h1>
            <p className="mt-1 text-sm text-slate-500">
              This email and password sign you in to the distributor app.
            </p>
            <Field
              id="email"
              label="Email address"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="ops@yourcompany.co.ke"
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
            <h1 className="text-xl font-bold text-slate-900">Company details</h1>
            <p className="mt-1 text-sm text-slate-500">
              These details appear on delivery records and compliance reports.
            </p>
            <Field
              id="businessName"
              label="Business name"
              value={businessName}
              onChange={setBusinessName}
              placeholder="e.g. Nairobi Central Haulage"
            />
            <Field
              id="registrationNumber"
              label="Registration number"
              value={registrationNumber}
              onChange={setRegistrationNumber}
              placeholder="CPR/2019/123456"
            />
            <Field
              id="licenseNumber"
              label="EPRA licence number"
              value={licenseNumber}
              onChange={setLicenseNumber}
              placeholder="EPRA/DIST/0001"
            />
            <Field
              id="warehouseAddress"
              label="Warehouse address"
              value={warehouseAddress}
              onChange={setWarehouseAddress}
              placeholder="Industrial Area, Road A"
            />
            <div className="grid grid-cols-2 gap-3">
              <Field
                id="city"
                label="City / town"
                value={city}
                onChange={setCity}
                placeholder="Nairobi"
              />
              <Field
                id="county"
                label="County"
                value={county}
                onChange={setCounty}
                placeholder="Nairobi"
              />
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="flex flex-1 flex-col">
            <h1 className="text-xl font-bold text-slate-900">Fleet and capacity</h1>
            <p className="mt-1 text-sm text-slate-500">
              This helps plan routes and keep depot stock accurate.
            </p>
            <Field
              id="fleetSize"
              label="Fleet size (vehicles)"
              value={fleetSize}
              onChange={setFleetSize}
              placeholder="1"
              type="number"
            />
            <Field
              id="warehouseCapacity"
              label="Warehouse capacity (cylinders)"
              value={warehouseCapacity}
              onChange={setWarehouseCapacity}
              placeholder="500"
              type="number"
            />
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-primary-50 px-3 py-2.5 text-primary-800 ring-1 ring-inset ring-primary-200">
              <Users className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <p className="text-xs leading-relaxed">
                You can invite drivers and assign vehicles after the account is
                approved.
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
                I accept the LPGINTELLIGENCE distributor terms and EPRA data rules.
              </span>
            </label>
          </div>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 ring-1 ring-inset ring-rose-200"
          >
            {error}
          </p>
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
              : step === 3
                ? submitting
                  ? 'Creating distributor account…'
                  : 'Create distributor account'
                : 'Continue'}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400">
            <Building2 className="h-3.5 w-3.5" aria-hidden />
            New accounts are reviewed by a platform administrator.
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
  type?: 'text' | 'number' | 'email' | 'password';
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
