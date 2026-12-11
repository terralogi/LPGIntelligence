'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import { Loader2, LogOut, Phone, ShieldCheck, Truck } from 'lucide-react';

import { MobileHeader } from '@/components/mobile/MobileHeader';
import { InstallAppCard } from '@/components/pwa/InstallAppCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatPhone } from '@/lib/format';
import {
  DRIVER_PROFILE_QUERY,
  SET_DRIVER_DEPOT_MUTATION,
  type DriverProfileData,
} from '@/lib/data/driver-live';

type DriverDepot = {
  id: string;
  businessName: string;
  registrationNumber: string;
};

export function DriverProfileLive() {
  const { data, loading } = useQuery<DriverProfileData>(DRIVER_PROFILE_QUERY, {
    fetchPolicy: 'cache-and-network',
    errorPolicy: 'all',
  });
  const driver = data?.myDriver;

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    window.location.assign('/distributor/signin');
  }

  return (
    <div>
      <MobileHeader title="Driver profile" subtitle="Depot membership and vehicle" />

      <div className="space-y-4 px-4 py-4">
        {loading && !driver ? (
          <p className="text-sm text-slate-500">Loading profile…</p>
        ) : driver ? (
          <>
            <section className="rounded-xl border border-slate-300 bg-white p-4 shadow-card">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary-600 text-sm font-bold text-white">
                  {driver.fullName
                    .split(' ')
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-bold text-slate-900">
                    {driver.fullName}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {driver.distributor?.businessName ?? 'No depot linked yet'}
                  </p>
                </div>
                <StatusBadge status={driver.isApproved ? 'approved' : 'pending'} />
              </div>

              <dl className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Phone</dt>
                  <dd className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                    <Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden />
                    {driver.phoneNumber ? formatPhone(driver.phoneNumber) : '—'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Driving licence</dt>
                  <dd className="font-mono text-[11px] font-medium text-slate-800">
                    {driver.licenceNumber ?? '—'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Depot registration</dt>
                  <dd className="font-mono text-[11px] font-medium text-slate-800">
                    {driver.distributor?.registrationNumber ?? 'Not linked'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Vehicle</dt>
                  <dd className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                    <Truck className="h-3.5 w-3.5 text-slate-400" aria-hidden />
                    {driver.vehicle
                      ? `${driver.vehicle.plateNumber}${driver.vehicle.model ? ` · ${driver.vehicle.model}` : ''}`
                      : 'Not assigned'}
                  </dd>
                </div>
              </dl>

              {driver.vehicle ? (
                <p className="mt-2 text-[11px] text-slate-500">
                  Load capacity: {driver.vehicle.cylinderCapacity} cylinders
                </p>
              ) : null}
            </section>

            <DriverDepotForm currentDepot={driver.distributor} />

            <section className="flex items-start gap-2 rounded-lg bg-primary-50 px-3 py-2.5 text-primary-800 ring-1 ring-inset ring-primary-200">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <p className="text-xs leading-relaxed">
                Your depot approves driver accounts and assigns vehicles and trips.
                Contact your depot manager if any details need updating.
              </p>
            </section>

            <InstallAppCard role="distributor" />

            <button
              type="button"
              onClick={() => void signOut()}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" aria-hidden />
              Sign out
            </button>
          </>
        ) : (
          <p className="text-sm text-slate-500">No driver profile found.</p>
        )}
      </div>
    </div>
  );
}

function DriverDepotForm({ currentDepot }: { currentDepot: DriverDepot | null }) {
  const [number, setNumber] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [setDepot, { loading }] = useMutation(SET_DRIVER_DEPOT_MUTATION, {
    refetchQueries: ['DriverGate', 'DriverProfile'],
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
      setNotice(
        currentDepot
          ? 'Depot changed. Your new depot will review your account before approving you.'
          : 'Depot linked. Your depot will review your account before approving you.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not link depot.');
    }
  }

  return (
    <section className="rounded-xl border border-slate-300 bg-white p-4 shadow-card">
      <h2 className="text-sm font-bold text-slate-900">Depot membership</h2>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">
        {currentDepot
          ? `Linked to ${currentDepot.businessName}. Changing depot puts your account back into pending approval.`
          : 'Enter the registration number for the depot you drive for. Your depot will approve your account.'}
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

      <form onSubmit={submit} className="mt-3">
        <label
          htmlFor="depotRegistrationNumber"
          className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
        >
          Depot registration number
        </label>
        <input
          id="depotRegistrationNumber"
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
          {loading ? 'Saving…' : currentDepot ? 'Change depot' : 'Link depot'}
        </button>
      </form>
    </section>
  );
}
