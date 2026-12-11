'use client';

import { useState } from 'react';
import { gql, useMutation, useQuery } from '@apollo/client';
import {
  Check,
  ChevronLeft,
  Flame,
  LocateFixed,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react';
import {
  LIVE_BRANDS_QUERY,
  mapLiveBrands,
  type LiveBrandsResult,
} from '@/lib/data/live-brands';
import { cn } from '@/lib/cn';

const STEPS = ['Welcome', 'Account', 'Shop setup', 'Brands'];

const SHOP_TYPES = [
  { value: 'standalone', label: 'Standalone gas shop' },
  { value: 'supermarket', label: 'Supermarket' },
  { value: 'kiosk', label: 'Kiosk' },
  { value: 'petrol_station', label: 'Petrol station' },
  { value: 'other', label: 'Other' },
];

const REGISTER_VENDOR_MUTATION = gql`
  mutation RegisterVendor(
    $username: String!
    $password: String!
    $email: String
    $businessName: String!
    $phoneNumber: String!
    $registrationNumber: String
    $shopType: String
    $ownerName: String
    $mpesaNumber: String
    $physicalAddress: String
    $city: String
    $county: String
    $latitude: Decimal
    $longitude: Decimal
    $brandIds: [ID]
    $acceptTerms: Boolean!
  ) {
    registerVendor(
      username: $username
      password: $password
      email: $email
      businessName: $businessName
      phoneNumber: $phoneNumber
      registrationNumber: $registrationNumber
      shopType: $shopType
      ownerName: $ownerName
      mpesaNumber: $mpesaNumber
      physicalAddress: $physicalAddress
      city: $city
      county: $county
      latitude: $latitude
      longitude: $longitude
      brandIds: $brandIds
      acceptTerms: $acceptTerms
    ) {
      ok
      vendor {
        id
        businessName
        isVerified
        brands {
          id
          name
        }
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

export function VendorOnboardingForm({ signedIn }: { signedIn: boolean }) {
  const { data: liveBrands } = useQuery<LiveBrandsResult>(LIVE_BRANDS_QUERY, {
    fetchPolicy: 'cache-and-network',
    errorPolicy: 'all',
  });
  const brands = mapLiveBrands(liveBrands?.allBrands);
  const [registerVendor, { loading: submitting }] = useMutation(
    REGISTER_VENDOR_MUTATION,
  );

  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [shopType, setShopType] = useState('standalone');
  const [physicalAddress, setPhysicalAddress] = useState('');
  const [city, setCity] = useState('');
  const [county, setCounty] = useState('');
  const [mpesaNumber, setMpesaNumber] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function captureLocation() {
    setError(null);
    if (!navigator.geolocation) {
      setError('Location is not available in this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setLocating(false);
      },
      () => {
        setError('Could not read your location. Allow location access and retry.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function submit() {
    setError(null);

    const username = email.trim().toLowerCase();
    try {
      await registerVendor({
        variables: {
          username,
          password,
          email: username,
          businessName: shopName.trim(),
          phoneNumber: toKenyanPhone(phone),
          registrationNumber: registrationNumber.trim() || null,
          shopType,
          ownerName: ownerName.trim() || null,
          mpesaNumber: mpesaNumber ? toKenyanPhone(mpesaNumber) : '',
          physicalAddress: physicalAddress.trim(),
          city: city.trim(),
          county: county.trim(),
          latitude: latitude === null ? null : latitude.toFixed(7),
          longitude: longitude === null ? null : longitude.toFixed(7),
          brandIds: selected,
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
      window.location.assign('/vendor/home');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Vendor registration failed.',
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
      if (
        !shopName.trim() ||
        !ownerName.trim() ||
        !registrationNumber.trim() ||
        !physicalAddress.trim() ||
        !city.trim() ||
        !county.trim()
      ) {
        return setError('Complete all shop and location details.');
      }
      if (mpesaNumber.trim() && !isValidKenyanPhone(mpesaNumber)) {
        return setError(
          'Enter a valid M-Pesa number (e.g. 0712345678 or +254712345678).',
        );
      }
      if (latitude === null || longitude === null) {
        return setError('Capture your shop GPS location.');
      }
    }
    if (step === 3) {
      if (brands.length > 0 && selected.length === 0) {
        return setError('Select at least one brand you sell.');
      }
      if (!acceptedTerms) {
        return setError('Accept the terms to create your vendor account.');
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
            <p className="text-sm font-bold">LPGINTEL</p>
            <p className="text-[11px] text-primary-100">Vendor setup · Kenya</p>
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
              Create your shop account, choose the brands you sell and order stock
              from distributors in one place.
            </p>
            <ul className="mt-4 space-y-2">
              {[
                { icon: Store, text: 'One shop account, all your brands' },
                { icon: Truck, text: 'Same-day delivery you can track' },
                { icon: ShieldCheck, text: 'EPRA-compliant cylinder records' },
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
                  href="/vendor/signin"
                  className="font-semibold text-primary-700 underline"
                >
                  Sign in to your shop
                </a>
              </p>
            ) : null}
          </div>
        ) : null}

        {step === 1 ? (
          <div className="flex flex-1 flex-col">
            <h1 className="text-xl font-bold text-slate-900">Create your account</h1>
            <p className="mt-1 text-sm text-slate-500">
              This email and password sign you in to the vendor app.
            </p>
            <Field
              id="email"
              label="Email address"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="owner@yourshop.co.ke"
            />
            <Field
              id="password"
              label="Password"
              type="password"
              value={password}
              onChange={setPassword}
              placeholder="At least 8 characters"
            />
            <Field
              id="phone"
              label="Phone number"
              type="tel"
              value={phone}
              onChange={setPhone}
              placeholder="712 345 678"
              prefix="+254"
            />
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              Phone verification is recorded as pending until SMS verification is
              enabled. You can still receive delivery updates through your account.
            </p>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="flex flex-1 flex-col">
            <h1 className="text-xl font-bold text-slate-900">Set up your shop</h1>
            <p className="mt-1 text-sm text-slate-500">
              This helps distributors find you and keeps EPRA records accurate.
            </p>
            <Field
              id="shopName"
              label="Shop name"
              value={shopName}
              onChange={setShopName}
              placeholder="e.g. Wanjiku Gas Point"
            />
            <Field
              id="ownerName"
              label="Owner name"
              value={ownerName}
              onChange={setOwnerName}
              placeholder="Full name"
            />
            <Field
              id="registrationNumber"
              label="KRA PIN / registration number"
              value={registrationNumber}
              onChange={setRegistrationNumber}
              placeholder="P051234567X"
            />
            <div className="mt-4">
              <label
                htmlFor="shopType"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Shop type
              </label>
              <select
                id="shopType"
                value={shopType}
                onChange={(event) => setShopType(event.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-primary-500"
              >
                {SHOP_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <Field
              id="physicalAddress"
              label="Physical address"
              value={physicalAddress}
              onChange={setPhysicalAddress}
              placeholder="Market street, building"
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
            <Field
              id="mpesaNumber"
              label="M-Pesa number (optional)"
              type="tel"
              value={mpesaNumber}
              onChange={setMpesaNumber}
              placeholder="712 345 678"
              prefix="+254"
            />
            <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              GPS location
            </label>
            <button
              type="button"
              onClick={captureLocation}
              disabled={locating}
              className={cn(
                'mt-1 flex min-h-[48px] w-full items-center gap-2 rounded-lg border px-3 text-left text-sm disabled:opacity-60',
                latitude !== null && longitude !== null
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
              )}
            >
              <LocateFixed className="h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 truncate">
                {locating
                  ? 'Reading your location…'
                  : latitude !== null && longitude !== null
                    ? `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
                    : 'Capture current location'}
              </span>
              {latitude !== null && longitude !== null ? (
                <Check className="h-4 w-4 shrink-0" aria-hidden />
              ) : null}
            </button>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="flex flex-1 flex-col">
            <h1 className="text-xl font-bold text-slate-900">Which brands do you sell?</h1>
            <p className="mt-1 text-sm text-slate-500">
              Pick all that apply. You can change these later in your profile.
            </p>
            {brands.length === 0 ? (
              <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
                The brand catalogue is not available yet. You can finish setup and
                add brands later.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {brands.map((brand) => {
                  const active = selected.includes(brand.id);
                  return (
                    <button
                      key={brand.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setSelected((previous) =>
                          previous.includes(brand.id)
                            ? previous.filter((id) => id !== brand.id)
                            : [...previous, brand.id],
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
                      <span className="mt-2 text-xs font-semibold text-slate-900">
                        {brand.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            <label className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-slate-600">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(event) => setAcceptedTerms(event.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300"
              />
              <span>
                I accept the LPGINTEL terms and EPRA data rules, and confirm
                the shop details are accurate.
              </span>
            </label>
          </div>
        ) : null}

        <div className="mt-auto pt-6">
          <button
            type="button"
            onClick={next}
            disabled={submitting || locating}
            className="min-h-[52px] w-full rounded-lg bg-accent-500 text-sm font-bold text-slate-900 shadow-card hover:bg-accent-400 disabled:opacity-60"
          >
            {step === 0
              ? 'Get started'
              : step === 3
                ? submitting
                  ? 'Creating vendor account…'
                  : 'Create vendor account'
                : 'Continue'}
          </button>
          {step === 0 ? (
            <p className="mt-3 text-center text-[11px] text-slate-400">
              By continuing you agree to the LPGINTEL terms and EPRA data rules.
            </p>
          ) : null}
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
  prefix,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: 'text' | 'email' | 'password' | 'tel';
  prefix?: string;
}) {
  return (
    <div className="mt-4">
      <label
        htmlFor={id}
        className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
      >
        {label}
      </label>
      <div className="mt-1 flex items-center rounded-lg border border-slate-200 bg-white focus-within:border-primary-500">
        {prefix ? (
          <span className="border-r border-slate-200 px-3 py-3 text-sm font-medium text-slate-500">
            {prefix}
          </span>
        ) : null}
        <input
          id={id}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className={cn(
            'min-h-[48px] w-full px-3 text-sm outline-none',
            prefix ? 'rounded-r-lg' : 'rounded-lg',
          )}
        />
      </div>
    </div>
  );
}
