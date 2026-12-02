'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
};

export function MobileNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-300 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div
        className="mx-auto grid w-full max-w-md md:max-w-2xl"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium',
                active ? 'text-primary-700' : 'text-slate-500 hover:text-slate-800',
              )}
            >
              <span
                className={cn(
                  'grid h-8 w-8 place-items-center rounded-lg',
                  active ? 'bg-primary-50' : 'bg-transparent',
                )}
              >
                <item.icon className="h-5 w-5" aria-hidden />
              </span>
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
