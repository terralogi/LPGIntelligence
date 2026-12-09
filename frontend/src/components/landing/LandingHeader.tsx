'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Flame, Menu, X } from 'lucide-react';
import { ModeBadge } from '@/components/mode/ModeBadge';

const NAV = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#who-its-for', label: "Who it's for" },
  { href: '#platforms', label: 'Platforms' },
  { href: '#faqs', label: 'FAQs' },
];

export function LandingHeader() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-300 bg-white/95 backdrop-blur">
      <div className="mx-auto flex min-h-[68px] max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="LPGINTELLIGENCE home">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary-600 text-white shadow-card">
            <Flame className="h-5 w-5" aria-hidden />
          </span>
          <span className="leading-tight">
            <span className="flex items-center gap-1.5 text-sm font-extrabold tracking-tight text-slate-900">
              LPGINTELLIGENCE
              <ModeBadge />
            </span>
            <span className="block text-[11px] text-slate-500">LPG coordination · Kenya</span>
          </span>
        </Link>

        <nav aria-label="Primary" className="ml-8 hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/vendor/onboarding"
            className="hidden min-h-[44px] items-center rounded-lg bg-primary-600 px-4 text-sm font-semibold text-white hover:bg-primary-700 sm:inline-flex"
          >
            Get started
          </Link>
          <Link
            href="/dashboard"
            className="hidden min-h-[44px] items-center rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
          >
            Sign in
          </Link>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls={open ? 'mobile-menu' : undefined}
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="grid h-11 w-11 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden"
          >
            {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
          </button>
        </div>
      </div>

      {open ? (
        <div id="mobile-menu" className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Link
              href="/vendor/onboarding"
              onClick={() => setOpen(false)}
              className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-primary-600 px-3 text-sm font-semibold text-white hover:bg-primary-700"
            >
              Get started
            </Link>
            <Link
              href="/dashboard"
              onClick={() => setOpen(false)}
              className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Sign in
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
