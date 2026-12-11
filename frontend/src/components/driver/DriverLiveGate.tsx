'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { gql, useQuery } from '@apollo/client';

import { DistributorShell } from '@/components/mobile/DistributorShell';

const DRIVER_GATE_QUERY = gql`
  query DriverGate {
    myDriver {
      id
      isApproved
      distributor {
        id
      }
    }
  }
`;

type DriverGateData = {
  myDriver: {
    id: string;
    isApproved: boolean;
    distributor: { id: string } | null;
  } | null;
};

export function DriverLiveGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data, loading, error, refetch } = useQuery<DriverGateData>(
    DRIVER_GATE_QUERY,
    { fetchPolicy: 'cache-and-network', errorPolicy: 'all' },
  );
  const driver = data?.myDriver;
  const isProfile = pathname === '/distributor/profile';
  const authError = error?.graphQLErrors.some((item) =>
    /authentication required|not authenticated/i.test(item.message),
  );

  useEffect(() => {
    if (loading || error) return;
    if (!driver) {
      router.replace('/distributor/onboarding');
      return;
    }
    if (!driver.distributor) {
      if (!isProfile) router.replace('/distributor/profile');
      return;
    }
    if (!driver.isApproved && !isProfile) {
      router.replace('/distributor/pending');
    }
  }, [driver, error, isProfile, loading, router]);

  if (authError) return <DriverSignIn />;
  if (error && !driver) {
    return <DriverLoadError busy={loading} onRetry={() => void refetch()} />;
  }
  if (!driver) return <DriverLoading />;
  if (!driver.distributor && !isProfile) return <DriverLoading />;
  if (!driver.isApproved && !isProfile) return <DriverLoading />;

  return <DistributorShell>{children}</DistributorShell>;
}

function DriverLoading() {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <div className="text-center">
        <span className="mx-auto block h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-primary-600" />
        <p className="mt-3 text-sm font-medium text-slate-600">
          Loading your driver workspace…
        </p>
      </div>
    </div>
  );
}

function DriverLoadError({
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
          We couldn&apos;t load your driver account
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          The server did not respond. Your account is safe — retry, or sign in
          again if the problem continues.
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
            href="/distributor/signin"
            className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Sign in again
          </a>
        </div>
      </div>
    </div>
  );
}

function DriverSignIn() {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <div className="w-full max-w-md rounded-xl border border-slate-300 bg-white p-6 text-center shadow-card">
        <h1 className="text-lg font-bold text-slate-900">Sign in to the driver app</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Sign in with your driver account to see assigned trips and record
          cylinder movements.
        </p>
        <div className="mt-4 space-y-2">
          <a
            href="/distributor/signin"
            className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-primary-600 px-4 text-sm font-semibold text-white hover:bg-primary-700"
          >
            Sign in
          </a>
          <a
            href="/distributor/signup"
            className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-primary-200 bg-primary-50 px-4 text-sm font-semibold text-primary-700 hover:bg-primary-100"
          >
            New driver? Register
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
