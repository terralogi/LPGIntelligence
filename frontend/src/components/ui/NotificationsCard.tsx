'use client';

import { useMutation, useQuery } from '@apollo/client';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import {
  MARK_NOTIFICATION_READ_MUTATION,
  NOTIFICATIONS_QUERY,
} from '@/lib/queries';
import { formatRelative } from '@/lib/format';
import { useRealtimeRefresh } from '@/lib/supabase';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/States';

/**
 * Ops inbox — rows are written by the Supabase `daily-digest` Edge Function
 * (see supabase/functions/daily-digest) and arrive live via Realtime, which
 * triggers the parent's refetch. Bell marks items read via GraphQL.
 */
export function NotificationsCard({
  onChanged,
}: {
  onChanged?: () => void;
}) {
  const { data, refetch } = useQuery(NOTIFICATIONS_QUERY, {
    variables: { unreadOnly: false },
  });
  const [markRead] = useMutation(MARK_NOTIFICATION_READ_MUTATION, {
    onCompleted: () => {
      refetch();
      onChanged?.();
    },
  });

  useRealtimeRefresh(['notifications'], () => {
    void refetch();
  });

  const notes: any[] = data?.notifications ?? [];
  const unread = notes.filter((n: any) => !n.isRead).length;

  return (
    <Card>
      <CardHeader
        title="Notifications"
        subtitle={
          unread > 0
            ? `${unread} unread — written by the nightly digest`
            : 'All caught up'
        }
        action={
          <span
            className="inline-flex min-h-[28px] items-center gap-1.5 rounded-full bg-slate-100 px-2.5 text-xs font-semibold text-slate-600"
            role="status"
          >
            <Bell className="h-3.5 w-3.5" aria-hidden />
            {unread}
          </span>
        }
      />
      {notes.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          hint="The daily-digest Edge Function posts the morning ops summary here (pg_cron → function → this table)."
        />
      ) : (
        <ul className="divide-y divide-slate-50">
          {notes.slice(0, 6).map((n: any) => (
            <li
              key={n.id}
              className={`flex items-start justify-between gap-3 px-4 py-2.5 sm:px-5 ${n.isRead ? 'opacity-60' : ''}`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={n.severity} />
                  <span className="text-[11px] text-slate-400">
                    {formatRelative(n.createdAt)}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-sm font-medium text-slate-900">
                  {n.linkUrl ? (
                    <Link href={n.linkUrl} className="hover:underline">
                      {n.title}
                    </Link>
                  ) : (
                    n.title
                  )}
                </p>
                {n.body ? (
                  <p className="truncate text-xs text-slate-500">{n.body}</p>
                ) : null}
              </div>
              {!n.isRead ? (
                <button
                  type="button"
                  onClick={() => markRead({ variables: { notificationId: n.id } })}
                  className="min-h-[36px] shrink-0 rounded-xl px-2 text-xs font-medium text-brand-700 hover:bg-brand-50"
                  aria-label={`Mark "${n.title}" as read`}
                >
                  Done
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
