'use client';

import { useState } from 'react';
import { CheckCircle2, Save, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/cn';

const ROLES = [
  { value: 'customer', label: 'Customer' },
  { value: 'vendor', label: 'Vendor / gas shop' },
  { value: 'driver', label: 'Distributor driver' },
  { value: 'depot', label: 'Depot manager' },
  { value: 'brand', label: 'Brand manager' },
  { value: 'plant', label: 'Plant operator' },
  { value: 'regulatory', label: 'Regulatory / EPRA' },
  { value: 'other', label: 'Other' },
];

const STORAGE_KEY = 'lpgintel.enquiries';

type FormState = {
  name: string;
  organization: string;
  role: string;
  email: string;
  phone: string;
  county: string;
  message: string;
  consent: boolean;
};

const EMPTY: FormState = {
  name: '',
  organization: '',
  role: '',
  email: '',
  phone: '',
  county: '',
  message: '',
  consent: false,
};

export function EnquiryForm() {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function validate(): Record<string, string> {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = 'Enter your name.';
    if (!form.role) next.role = 'Select your role.';
    if (form.role && form.role !== 'customer' && !form.organization.trim()) {
      next.organization = 'Enter your organization for a business enquiry.';
    }

    const email = form.email.trim();
    const phone = form.phone.trim();
    if (!email && !phone) {
      next.contact = 'Provide at least one work email or phone number.';
    } else {
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        next.email = 'Enter a valid email address.';
      }
      if (phone && phone.replace(/\D/g, '').length < 9) {
        next.phone = 'Enter a valid phone number, e.g. +254 7XX XXX XXX.';
      }
    }
    if (!form.message.trim()) next.message = 'Tell us what you need to coordinate.';
    return next;
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const existing = raw ? (JSON.parse(raw) as unknown[]) : [];
      existing.push({ ...form, savedAt: new Date().toISOString() });
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
      setSaved(true);
      setForm(EMPTY);
    } catch {
      setErrors({ form: 'Could not save on this device. Check your browser storage settings.' });
    }
  }

  if (saved) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-emerald-700">
            <CheckCircle2 className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-bold text-emerald-900">Saved on this device</p>
            <p className="mt-1 text-xs leading-relaxed text-emerald-800">
              Your enquiry draft is stored in this browser. It has not been sent to
              LPGINTELLIGENCE — an enquiry endpoint is not connected in this preview.
            </p>
            <button
              type="button"
              onClick={() => setSaved(false)}
              className="mt-3 min-h-[40px] rounded-lg bg-white px-3 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-300 hover:bg-emerald-100"
            >
              Save another enquiry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const errorList = Object.entries(errors).filter(([key]) => key !== 'form' && key !== 'contact');

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3">
      <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
        <p>
          Prototype form: this saves a draft in this browser only. It does not send an enquiry.
        </p>
      </div>

      {errors.form ? (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-inset ring-rose-200">
          {errors.form}
        </p>
      ) : null}

      {errorList.length > 0 ? (
        <div role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-inset ring-rose-200">
          <p className="font-semibold">Please fix the following:</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5">
            {errorList.map(([key, message]) => (
              <li key={key}>
                <a href={`#enquiry-${key}`} className="underline">
                  {message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="enquiry-name" label="Name" error={errors.name} required>
          <input
            id="enquiry-name"
            value={form.name}
            onChange={(event) => update('name', event.target.value)}
            autoComplete="name"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'enquiry-name-error' : undefined}
            className={inputClass(Boolean(errors.name))}
          />
        </Field>

        <Field
          id="enquiry-organization"
          label="Organization"
          error={errors.organization}
          hint={form.role && form.role !== 'customer' ? 'Required for business enquiries.' : 'Optional for customers.'}
        >
          <input
            id="enquiry-organization"
            value={form.organization}
            onChange={(event) => update('organization', event.target.value)}
            autoComplete="organization"
            aria-invalid={Boolean(errors.organization)}
            aria-describedby={errors.organization ? 'enquiry-organization-error' : undefined}
            className={inputClass(Boolean(errors.organization))}
          />
        </Field>

        <Field id="enquiry-role" label="Role" error={errors.role} required>
          <select
            id="enquiry-role"
            value={form.role}
            onChange={(event) => update('role', event.target.value)}
            aria-invalid={Boolean(errors.role)}
            aria-describedby={errors.role ? 'enquiry-role-error' : undefined}
            className={inputClass(Boolean(errors.role))}
          >
            <option value="">Select your role…</option>
            {ROLES.map((role) => (
              <option key={role.value} value={role.value}>{role.label}</option>
            ))}
          </select>
        </Field>

        <Field id="enquiry-county" label="County / town" hint="Optional.">
          <input
            id="enquiry-county"
            value={form.county}
            onChange={(event) => update('county', event.target.value)}
            autoComplete="address-level2"
            className={inputClass(false)}
          />
        </Field>

        <Field id="enquiry-email" label="Work email" error={errors.email}>
          <input
            id="enquiry-email"
            type="email"
            value={form.email}
            onChange={(event) => update('email', event.target.value)}
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'enquiry-email-error' : undefined}
            className={inputClass(Boolean(errors.email))}
          />
        </Field>

        <Field id="enquiry-phone" label="Phone" error={errors.phone}>
          <input
            id="enquiry-phone"
            type="tel"
            value={form.phone}
            onChange={(event) => update('phone', event.target.value)}
            autoComplete="tel"
            placeholder="+254 7XX XXX XXX"
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? 'enquiry-phone-error' : undefined}
            className={inputClass(Boolean(errors.phone))}
          />
        </Field>
      </div>

      {errors.contact ? (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-inset ring-rose-200">
          {errors.contact}
        </p>
      ) : null}

      <Field id="enquiry-message" label="Message" error={errors.message} required>
        <textarea
          id="enquiry-message"
          value={form.message}
          onChange={(event) => update('message', event.target.value)}
          rows={4}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? 'enquiry-message-error' : undefined}
          className={cn(inputClass(Boolean(errors.message)), 'py-2.5')}
        />
      </Field>

      <label className="flex items-start gap-2 text-xs text-slate-600">
        <input
          type="checkbox"
          checked={form.consent}
          onChange={(event) => update('consent', event.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary-600"
        />
        <span>I agree to be contacted about this enquiry. Marketing consent is optional.</span>
      </label>

      <button
        type="submit"
        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 text-sm font-semibold text-white hover:bg-primary-700"
      >
        <Save className="h-4 w-4" aria-hidden />
        Save enquiry draft on this device
      </button>

      <p className="text-[11px] leading-relaxed text-slate-500">
        Do not include sensitive operational or personal documents. A privacy policy and real
        enquiry endpoint must be connected before production collection.
      </p>
    </form>
  );
}

function inputClass(hasError: boolean) {
  return cn(
    'min-h-[44px] w-full rounded-lg border bg-white px-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-primary-500',
    hasError ? 'border-rose-400' : 'border-slate-300',
  );
}

function Field({
  id,
  label,
  error,
  hint,
  required,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-slate-600">
        {label}
        {required ? <span className="text-rose-600"> *</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-[11px] font-medium text-rose-700">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-[11px] text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}
