'use client';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useMemo, useState } from 'react';

let singleton: SupabaseClient | null = null;

/** Supabase client for Realtime only (data stays behind Django GraphQL). Null when unconfigured. */
export function getSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  if (!singleton) singleton = createClient(url, key);
  return singleton;
}

/**
 * Re-subscribe to Postgres changes on ops tables and refetch Apollo queries.
 * No-op when Supabase env is missing (dashboard still works via polling/refresh).
 */
export function useRealtimeRefresh(
  tables: string[],
  onChange: () => void,
): { live: boolean } {
  const [live, setLive] = useState(false);
  const supabase = useMemo(getSupabase, []);

  useEffect(() => {
    if (!supabase) return;
    const channel = supabase
      .channel('ops')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public' },
        (payload) => {
          if (tables.includes((payload as { table?: string }).table ?? '')) {
            onChange();
          }
        },
      )
      .subscribe((status) => setLive(status === 'SUBSCRIBED'));
    return () => {
      supabase.removeChannel(channel);
      setLive(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase]);

  return { live };
}
