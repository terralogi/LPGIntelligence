'use client';

import { useQuery } from '@apollo/client';
import { MapPin, Truck } from 'lucide-react';

import { MobileHeader } from '@/components/mobile/MobileHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  DRIVER_BASE_QUERY,
  DRIVER_ROUTES_QUERY,
  type DriverBaseData,
  type DriverRoutesData,
} from '@/lib/data/driver-live';

export function DriverTripsLive() {
  const today = new Date().toISOString().slice(0, 10);
  const { data: baseData, loading: baseLoading } = useQuery<DriverBaseData>(
    DRIVER_BASE_QUERY,
    { fetchPolicy: 'cache-and-network', errorPolicy: 'all' },
  );
  const driver = baseData?.myDriver;

  const { data: routesData, loading: routesLoading } = useQuery<DriverRoutesData>(
    DRIVER_ROUTES_QUERY,
    {
      variables: {
        distributorId: driver?.distributor.id ?? '',
        routeDate: today,
      },
      skip: !driver?.distributor.id,
      fetchPolicy: 'cache-and-network',
      errorPolicy: 'all',
    },
  );

  const routes = (routesData?.deliveryRoutes ?? []).filter(
    (route) => !driver?.vehicle?.id || route.vehicle?.id === driver.vehicle.id,
  );
  const loading = baseLoading || (Boolean(driver) && routesLoading);

  return (
    <div>
      <MobileHeader
        title="Today's trips"
        subtitle={
          driver
            ? `${driver.fullName} · ${driver.distributor.businessName}`
            : 'Depot driver workspace'
        }
      />

      <div className="space-y-4 px-4 py-4">
        {driver ? (
          <section className="rounded-xl bg-primary-700 p-4 text-white shadow-card">
            <p className="text-xs font-medium text-primary-100">Your depot</p>
            <p className="mt-0.5 text-lg font-extrabold">
              {driver.distributor.businessName}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-primary-100">
              <span className="inline-flex items-center gap-1">
                <Truck className="h-3 w-3" aria-hidden />
                {driver.vehicle
                  ? `${driver.vehicle.plateNumber} · ${driver.vehicle.cylinderCapacity} cylinders`
                  : 'No vehicle assigned yet'}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" aria-hidden />
                Depot registration {driver.distributor.registrationNumber}
              </span>
            </div>
          </section>
        ) : null}

        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Assigned trips</h2>
          <span className="text-[11px] text-slate-500">{today}</span>
        </div>

        {loading && routes.length === 0 ? (
          <p className="rounded-lg border border-slate-300 bg-white p-4 text-sm text-slate-500">
            Loading today&apos;s trips…
          </p>
        ) : routes.length === 0 ? (
          <div className="rounded-lg border border-slate-300 bg-white p-4 text-sm text-slate-500">
            No trips are assigned to you today. Your depot will assign routes for
            vendor deliveries and plant runs.
          </div>
        ) : (
          <div className="space-y-3">
            {routes.map((route) => (
              <section
                key={route.id}
                className="rounded-xl border border-slate-300 bg-white p-3.5 shadow-card"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-semibold text-slate-500">
                      {route.routeNumber}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {route.stopCount} stop{route.stopCount === 1 ? '' : 's'}
                      {route.totalDistanceKm
                        ? ` · ${Number(route.totalDistanceKm).toFixed(1)} km`
                        : ''}
                    </p>
                  </div>
                  <StatusBadge status={route.status} />
                </div>

                <ul className="mt-3 divide-y divide-slate-100">
                  {route.stops.map((stop) => (
                    <li key={stop.id} className="flex items-start gap-2 py-2">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary-50 text-[11px] font-bold text-primary-700">
                        {stop.stopOrder}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {stop.vendor?.businessName ?? 'Depot stop'}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {[stop.vendor?.physicalAddress, stop.vendor?.city, stop.vendor?.county]
                            .filter(Boolean)
                            .join(' · ') || 'No address recorded'}
                          {stop.order ? ` · ${stop.order.orderNumber}` : ''}
                        </p>
                      </div>
                      <StatusBadge status={stop.status} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
