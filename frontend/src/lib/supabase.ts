'use client';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useMemo, useRef, useState } from 'react';

let singleton: SupabaseClient | null = null;

/** Re-mint the Realtime JWT before the one-hour default expires. */
const TOKEN_REFRESH_MS = 45 * 60 * 1000;

/**
 * Supabase client for Realtime only (data stays behind Django GraphQL).
 * Null when unconfigured.
 *
 * Scoped RLS requires a Supabase-signed JWT with `vendor_id`,
 * `distributor_id`, `is_staff` and `app_roles` claims. The anon key alone
 * receives no events; `useRealtimeRefresh` exchanges the Django session for
 * that token through `/api/realtime-token`.
 */
export function getSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  if (!singleton) singleton = createClient(url, key);
  return singleton;
}

type RealtimeTokenResponse = { token?: string | null };

async function fetchRealtimeToken(): Promise<string | null> {
  try {
    const response = await fetch('/api/realtime-token', {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as RealtimeTokenResponse;
    return payload.token ?? null;
  } catch {
    return null;
  }
}

/**
 * Re-subscribe to Postgres changes on ops tables and refetch Apollo queries.
 * No-op when Supabase env is missing or Realtime is not configured
 * (dashboard still works via polling / manual refresh).
 */
export function useRealtimeRefresh(
  tables: string[],
  onChange: () => void,
  enabled = true,
): { live: boolean } {
  const [live, setLive] = useState(false);
  const supabase = useMemo(getSupabase, []);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const tablesKey = tables.join('|');
  const channelName = useRef(
    `ops-${Math.random().toString(36).slice(2)}`,
  ).current;

  useEffect(() => {
    if (!supabase || !enabled) return;
    const client: SupabaseClient = supabase;

    const allowed = new Set(tablesKey ? tablesKey.split('|') : []);
    let cancelled = false;
    let channel: ReturnType<SupabaseClient['channel']> | null = null;

    async function authorize(): Promise<boolean> {
      const token = await fetchRealtimeToken();
      if (!token || cancelled) return false;
      await client.realtime.setAuth(token);
      return !cancelled;
    }

    async function subscribe() {
      if (!(await authorize())) return;
      channel = client
        .channel(channelName)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public' },
          (payload) => {
            const table = (payload as { table?: string }).table ?? '';
            if (allowed.has(table)) onChangeRef.current();
          },
        )
        .subscribe((status) => {
          if (!cancelled) setLive(status === 'SUBSCRIBED');
        });
    }

    void subscribe();
    const refreshTimer = setInterval(() => {
      void authorize();
    }, TOKEN_REFRESH_MS);

    return () => {
      cancelled = true;
      clearInterval(refreshTimer);
      if (channel) void client.removeChannel(channel);
      setLive(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase, enabled, tablesKey, channelName]);

  return { live };
}
