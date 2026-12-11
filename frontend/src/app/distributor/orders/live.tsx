'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import { ArrowRight, Loader2, MoveRight } from 'lucide-react';

import { MobileHeader } from '@/components/mobile/MobileHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime } from '@/lib/format';
import {
  DRIVER_MOVEMENTS_QUERY,
  MOVEMENT_TYPES,
  RECORD_DRIVER_TRANSFER_MUTATION,
  TRANSFER_LABELS,
  counterpartyLabel,
  transferSize,
  type DriverMovementsData,
  type DriverTransfer,
} from '@/lib/data/driver-live';

const SIZES = ['6kg', '13kg', '22kg', '48kg'];

export function DriverMovementsLive() {
  const { data, loading, refetch } = useQuery<DriverMovementsData>(
    DRIVER_MOVEMENTS_QUERY,
    { fetchPolicy: 'cache-and-network', errorPolicy: 'all' },
  );
  const driver = data?.myDriver;
  const [recordTransfer, { loading: saving }] = useMutation(
    RECORD_DRIVER_TRANSFER_MUTATION,
  );

  const [movementType, setMovementType] = useState(MOVEMENT_TYPES[0].value);
  const [counterpartyId, setCounterpartyId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [size, setSize] = useState('13kg');
  const [quantity, setQuantity] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const config =
    MOVEMENT_TYPES.find((item) => item.value === movementType) ?? MOVEMENT_TYPES[0];
  const counterparties =
    config.endpoint === 'vendor'
      ? data?.allVendors ?? []
      : (data?.allFillingPlants ?? []).map((plant) => ({
          id: plant.id,
          businessName: plant.name,
        }));
  const brands = data?.allBrands ?? [];

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (!driver) return setError('Driver profile not loaded yet.');
    if (!counterpartyId) {
      return setError(
        config.endpoint === 'vendor' ? 'Choose a vendor.' : 'Choose a plant.',
      );
    }
    if (!brandId) return setError('Choose a cylinder brand.');
    if (Number(quantity) < 1) return setError('Quantity must be at least 1.');

    const distributorId = driver.distributor.id;
    const fromId =
      config.value === 'depot_to_vendor' || config.value === 'depot_to_plant'
        ? distributorId
        : counterpartyId;
    const toId =
      config.value === 'depot_to_vendor' || config.value === 'depot_to_plant'
        ? counterpartyId
        : distributorId;

    try {
      await recordTransfer({
        variables: {
          transferType: config.transferType,
          fromId,
          toId,
          items: [
            {
              brandId,
              cylinderSize: size,
              cylinderStatus: config.status,
              quantity: Number(quantity),
            },
          ],
        },
      });
      setQuantity('1');
      setNotice('Movement recorded.');
      void refetch();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not record movement.');
    }
  }

  return (
    <div>
      <MobileHeader
        title="Cylinder movements"
        subtitle={
          driver
            ? `${driver.distributor.businessName} · depot, vendor and plant handoffs`
            : 'Depot driver workspace'
        }
      />

      <div className="space-y-4 px-4 py-4">
        <form
          onSubmit={submit}
          className="rounded-xl border border-slate-300 bg-white p-3.5 shadow-card"
        >
          <h2 className="text-sm font-bold text-slate-900">Record a movement</h2>
          <p className="mt-1 text-[11px] text-slate-500">
            Every handoff updates depot, vendor or plant stock immediately.
          </p>

          {error ? (
            <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-inset ring-rose-200">
              {error}
            </p>
          ) : null}
          {notice ? (
            <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800 ring-1 ring-inset ring-emerald-200">
              {notice}
            </p>
          ) : null}

          <label className="mt-3 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Movement
          </label>
          <select
            value={movementType}
            onChange={(event) => {
              setMovementType(event.target.value as typeof movementType);
              setCounterpartyId('');
            }}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-primary-500"
          >
            {MOVEMENT_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <label className="mt-3 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            {config.endpoint === 'vendor' ? 'Vendor' : 'Filling plant'}
          </label>
          <select
            value={counterpartyId}
            onChange={(event) => setCounterpartyId(event.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-primary-500"
          >
            <option value="">
              Choose {config.endpoint === 'vendor' ? 'a vendor' : 'a plant'}
            </option>
            {counterparties.map((item) => (
              <option key={item.id} value={item.id}>
                {item.businessName}
              </option>
            ))}
          </select>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Brand
              </label>
              <select
                value={brandId}
                onChange={(event) => setBrandId(event.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-primary-500"
              >
                <option value="">Choose</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Size
              </label>
              <select
                value={size}
                onChange={(event) => setSize(event.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-primary-500"
              >
                {SIZES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3 flex items-end gap-3">
            <div className="flex-1">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Quantity
              </label>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-primary-500"
              />
            </div>
            <button
              type="submit"
              disabled={saving || loading}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-primary-600 px-4 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <MoveRight className="h-4 w-4" aria-hidden />
              )}
              {saving ? 'Saving…' : 'Record'}
            </button>
          </div>
        </form>

        <div>
          <h2 className="text-sm font-bold text-slate-900">Recent movements</h2>
          {loading && !data ? (
            <p className="mt-2 text-sm text-slate-500">Loading movements…</p>
          ) : (data?.myDriverTransfers ?? []).length === 0 ? (
            <p className="mt-2 rounded-lg border border-slate-300 bg-white p-4 text-sm text-slate-500">
              No movements recorded yet. Your first depot, vendor or plant handoff
              will appear here.
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {(data?.myDriverTransfers ?? []).map((transfer) => (
                <MovementRow key={transfer.id} transfer={transfer} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function MovementRow({ transfer }: { transfer: DriverTransfer }) {
  const label = TRANSFER_LABELS[transfer.transferType] ?? transfer.transferType;
  return (
    <li className="rounded-lg border border-slate-300 bg-white p-3 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">{label}</p>
          <p className="truncate text-[11px] text-slate-500">
            {counterpartyLabel(transfer) || 'Depot'}
          </p>
        </div>
        <span className="shrink-0 text-[10px] text-slate-400">
          {formatDateTime(transfer.createdAt)}
        </span>
      </div>
      <ul className="mt-2 space-y-1">
        {transfer.items.map((item) => {
          const size = transferSize(item.cylinderSize);
          return (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2 text-xs text-slate-600"
            >
              <span className="min-w-0 truncate">
                {item.quantity} × {item.brand?.name ?? 'Cylinder'}
                {size ? ` ${size}` : ''}
              </span>
              <StatusBadge status={item.cylinderStatus} />
            </li>
          );
        })}
      </ul>
    </li>
  );
}
