'use client';

import { useState } from 'react';
import { CheckCircle2, Clock, Smartphone, Wallet } from 'lucide-react';
import { MobileHeader } from '@/components/mobile/MobileHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAppMode } from '@/components/mode/AppModeProvider';
import { formatDateTime, formatKES, formatPhone } from '@/lib/format';
import { usePortalData } from '@/lib/data/DataProvider';
import { cn } from '@/lib/cn';

type Stage = 'ready' | 'waiting';

const STEPS = ['Ready', 'Requesting prompt', 'Waiting for payment', 'Verified paid'];

export default function VendorPaymentsPage() {
  const { transactions, vendor } = usePortalData().data;
  const { mode } = useAppMode();
  const [amount, setAmount] = useState(String(vendor.balanceKes));
  const [phone, setPhone] = useState(vendor.phone);
  const [stage, setStage] = useState<Stage>('ready');
  const [error, setError] = useState<string | null>(null);

  function pay(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const value = Number(amount);
    if (!value || value < 1) return setError('Enter an amount greater than zero.');
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 9) return setError('Enter a valid M-Pesa number (07…, 01… or +254…).');
    setStage('waiting');
  }

  return (
    <div>
      <MobileHeader title="Payments" subtitle="Outstanding invoices and M-Pesa receipts" />

      <div className="space-y-6 px-4 py-4">
        <section className="rounded-xl bg-primary-700 p-4 text-white shadow-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-primary-100">Outstanding balance</p>
              <p className="mt-0.5 text-3xl font-extrabold tabular-nums">{formatKES(vendor.balanceKes)}</p>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-white/15">
              <Wallet className="h-5 w-5" aria-hidden />
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-lg bg-white/10 px-2.5 py-2">
              <p className="text-primary-100">Credit limit</p>
              <p className="text-sm font-bold tabular-nums">{formatKES(vendor.creditLimitKes)}</p>
            </div>
            <div className="rounded-lg bg-white/10 px-2.5 py-2">
              <p className="text-primary-100">Available credit</p>
              <p className="text-sm font-bold tabular-nums">
                {formatKES(vendor.creditLimitKes - vendor.balanceKes)}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-slate-300 bg-white p-4 shadow-card">
          <h2 className="text-sm font-bold text-slate-900">Pay invoice</h2>
          <dl className="mt-1.5 space-y-1 rounded-lg bg-slate-50 px-3 py-2 text-[11px]">
            <div className="flex justify-between">
              <dt className="text-slate-500">Invoice</dt>
              <dd className="font-mono font-semibold text-slate-800">INV-2026-1042</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Merchant</dt>
              <dd className="font-medium text-slate-800">LPGINTELLIGENCE Nairobi Depot</dd>
            </div>
          </dl>

          <ol className="mt-3 grid grid-cols-4 gap-1 text-center" aria-label="Payment status steps">
            {STEPS.map((label, i) => {
              const active = stage === 'waiting' ? i === 2 : i === 0;
              return (
                <li key={label} className="flex flex-col items-center gap-1">
                  <span
                    className={cn(
                      'grid h-5 w-5 place-items-center rounded-full text-[10px] font-bold',
                      active ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-400',
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className={cn('text-[9px] leading-tight', active ? 'font-semibold text-primary-700' : 'text-slate-400')}>
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>

          {mode === 'live' ? (
            <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600 ring-1 ring-inset ring-slate-200">
              M-Pesa initiation is not connected in this build. Live payment
              history and outstanding balances are shown below for
              reconciliation.
            </div>
          ) : stage === 'waiting' ? (
            <div role="status" className="mt-3 rounded-lg bg-amber-50 p-3 text-amber-900 ring-1 ring-inset ring-amber-200">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <Clock className="h-4 w-4" aria-hidden />
                Waiting for payment
              </p>
              <p className="mt-1 text-xs">
                Demo amount {formatKES(Number(amount))} for {formatPhone(phone)}. No M-Pesa
                prompt is sent and no PIN is requested.
              </p>
              <p className="mt-1 text-[11px] font-medium">Simulated verification pending · no charge is made.</p>
              <button
                type="button"
                onClick={() => setStage('ready')}
                className="mt-2 text-xs font-semibold underline"
              >
                Cancel request
              </button>
            </div>
          ) : (
            <form onSubmit={pay} className="mt-3 space-y-3">
              <div>
                <label htmlFor="amount" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Amount (KES)
                </label>
                <input
                  id="amount"
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ''))}
                  className="min-h-[48px] w-full rounded-lg border border-slate-300 px-3 text-lg font-bold tabular-nums outline-none focus:border-primary-500"
                />
              </div>
              <div>
                <label htmlFor="mpesa" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  M-Pesa number
                </label>
                <div className="flex items-center rounded-lg border border-slate-300 focus-within:border-primary-500">
                  <span className="border-r border-slate-300 px-3 py-3 text-sm text-slate-500">+254</span>
                  <input
                    id="mpesa"
                    inputMode="tel"
                    value={phone.replace(/^0/, '')}
                    onChange={(e) => setPhone(`0${e.target.value.replace(/\D/g, '')}`)}
                    className="min-h-[48px] min-w-0 flex-1 rounded-r-lg px-3 outline-none"
                  />
                </div>
              </div>
              {error ? (
                <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-inset ring-rose-200">
                  {error}
                </p>
              ) : null}
              <button
                type="submit"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-accent-500 text-sm font-bold text-slate-900 hover:bg-accent-400"
              >
                <Smartphone className="h-4 w-4" aria-hidden />
                Simulate M-Pesa request
              </button>
            </form>
          )}
        </section>

        <section>
          <h2 className="mb-2 text-sm font-bold text-slate-900">Transaction history</h2>
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-300 bg-white shadow-card">
            {transactions.map((txn) => (
              <li key={txn.id} className="flex items-start gap-3 px-3 py-3">
                <span
                  className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                    txn.method === 'M-Pesa' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {txn.method === 'M-Pesa' ? (
                    <Smartphone className="h-4 w-4" aria-hidden />
                  ) : (
                    <Wallet className="h-4 w-4" aria-hidden />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-900">{txn.note}</p>
                  <p className="truncate text-[11px] text-slate-500">
                    {txn.method} · {txn.ref} · {formatDateTime(txn.date)}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold tabular-nums text-slate-900">{formatKES(txn.amountKes)}</p>
                  <StatusBadge
                    status={txn.status === 'pending' ? 'awaiting_verification' : txn.status}
                    className="mt-1"
                  />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
            <CheckCircle2 className="h-3 w-3" aria-hidden />
            Only server-verified M-Pesa confirmations are marked paid.
          </p>
        </section>
      </div>
    </div>
  );
}
