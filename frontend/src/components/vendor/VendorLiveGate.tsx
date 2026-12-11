'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useQuery } from '@apollo/client';

import { VendorShell } from '@/components/mobile/VendorShell';
import { PortalDataValueProvider } from '@/lib/data/DataProvider';
import type { DemoDataset } from '@/lib/data/provider-types';
import {
  VENDOR_LIVE_QUERY,
  mapVendorLiveData,
  type VendorLiveQueryResult,
} from '@/lib/data/vendor-live';
import { useRealtimeRefresh } from '@/lib/supabase';

/**
 * Live vendor workspace gate.
 *
 * Fetches the authenticated vendor's data once, maps it into the shared
 * portal dataset shape, and lets the existing vendor screens read it through
 * `usePortalData`.
 */
export function VendorLiveGate({ children }: { children: React.ReactNode }) {
  const { data, loading, error, refetch } = useQuery<VendorLiveQueryResult>(
    VENDOR_LIVE_QUERY,
    {
      fetchPolicy: 'cache-and-network',
      errorPolicy: 'all',
    },
  );

  useRealtimeRefresh(
    ['orders', 'order_items', 'payments', 'cylinder_inventory'],
    () => {
      void refetch();
    },
  );

  const mapped = useMemo(
    () => (data?.myVendor ? mapVendorLiveData(data) : null),
    [data],
  );

  const authError = error?.graphQLErrors.some((item) =>
    /authentication required|not authenticated/i.test(item.message),
  );
  const retriedRef = useRef(false);

  useEffect(() => {
    if (!error || authError || mapped || loading || retriedRef.current) return;
    retriedRef.current = true;
    const timer = window.setTimeout(() => {
      void refetch();
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [authError, error, loading, mapped, refetch]);

  if (loading && !mapped) return <VendorLoading />;
  if (!mapped) {
    if (authError) return <VendorSignIn />;
    if (error) {
      return (
        <VendorLoadError
          busy={loading}
          onRetry={() => {
            retriedRef.current = true;
            void refetch();
          }}
        />
      );
    }
    return <VendorNoProfile />;
  }

  return (
    <PortalDataValueProvider
      value={{
        mode: 'live',
        data: mapped as unknown as DemoDataset,
        connected: true,
      }}
    >
      <VendorShell>{children}</VendorShell>
    </PortalDataValueProvider>
  );
}

function VendorLoading() {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <div className="text-center">
        <span className="mx-auto block h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-primary-600" />
        <p className="mt-3 text-sm font-medium text-slate-600">
          Loading your vendor workspace…
        </p>
      </div>
    </div>
  );
}

function VendorLoadError({
  busy,
  onRetry,
}: {
  busy: boolean;
  onRetry: () => void;
}) {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <div className="w-full max-w-md rounded-xl border border-slate-300 bg-white p-6 text-center shadow-card">
        <h1 className="text-lg font-bold text-slate-900">
          We couldn&apos;t load your shop
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          The server did not respond in time. Your account and shop details are
          safe — retry, or sign in again if the problem continues.
        </p>
        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={onRetry}
            disabled={busy}
            className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-primary-600 px-4 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
          >
            {busy ? 'Retrying…' : 'Retry'}
          </button>
          <a
            href="/dashboard"
            className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to portal
          </a>
        </div>
      </div>
    </div>
  );
}

function VendorSignIn() {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <div className="w-full max-w-md rounded-xl border border-slate-300 bg-white p-6 text-center shadow-card">
        <h1 className="text-lg font-bold text-slate-900">Sign in to the vendor app</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          The vendor workspace shows live stock, orders and payments for the
          signed-in shop. Sign in with your vendor account to continue.
        </p>
        <div className="mt-4 space-y-2">
          <a
            href="/vendor/signin"
            className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-primary-600 px-4 text-sm font-semibold text-white hover:bg-primary-700"
          >
            Sign in
          </a>
          <a
            href="/vendor/onboarding"
            className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-primary-200 bg-primary-50 px-4 text-sm font-semibold text-primary-700 hover:bg-primary-100"
          >
            New vendor? Create a shop account
          </a>
          <a
            href="/"
            className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to home
          </a>
        </div>
      </div>
    </div>
  );
}

function VendorNoProfile() {
  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    window.location.assign('/dashboard');
  }

  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <div className="w-full max-w-md rounded-xl border border-slate-300 bg-white p-6 text-center shadow-card">
        <h1 className="text-lg font-bold text-slate-900">No vendor profile found</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          This account is not linked to a vendor shop yet. Ask an administrator
          to assign a vendor profile, or contact support for help.
        </p>
        <div className="mt-4 space-y-2">
          <a
            href="/vendor/onboarding"
            className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-primary-600 px-4 text-sm font-semibold text-white hover:bg-primary-700"
          >
            Complete vendor onboarding
          </a>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Sign out
          </button>
          <a
            href="mailto:support@lpgdel.com"
            className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Email support
          </a>
        </div>
      </div>
    </div>
  );
}
