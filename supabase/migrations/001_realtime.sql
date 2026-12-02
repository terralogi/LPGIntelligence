-- 001_realtime.sql — Supabase Realtime + RLS for the ops tables.
--
-- Run: `supabase db push` (linked project) or paste into the Dashboard SQL editor.
-- Django connects as the `postgres` superuser, so RLS never blocks the API.
-- Realtime clients use the anon key, so each published table needs a SELECT
-- policy — see SECURITY NOTE below.
--
-- SECURITY NOTE (MVP): anon SELECT is open on ops tables so the dashboard can
-- subscribe without Supabase Auth. Tighten this when Supabase Auth lands:
-- replace `USING (true)` with `auth.uid()`-scoped checks per holder.

-- ── 1. Publish the tables Django mutates most often ────────────────────────
-- (idempotent: skips tables already published, or not yet created by Django)
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'public.orders',
    'public.order_items',
    'public.payments',
    'public.inventory_transfers',
    'public.inventory_transfer_items',
    'public.cylinder_inventory',
    'public.delivery_routes',
    'public.route_stops',
    'public.notifications'
  ]
  LOOP
    IF to_regclass(t) IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = split_part(t, '.', 2)
      )
    THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE %s', t);
    END IF;
  END LOOP;
END
$$;

-- ── 2. Replica identity FULL so UPDATE/DELETE payloads carry the full row ──
-- (needed for the dashboard to patch rows without refetching)
-- ── 3. Anon SELECT policies for realtime delivery ──────────────────────────
-- Realtime postgres_changes are filtered by RLS of the subscribing key.
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'orders', 'order_items', 'payments', 'inventory_transfers',
    'inventory_transfer_items', 'cylinder_inventory',
    'delivery_routes', 'route_stops', 'notifications'
  ]
  LOOP
    IF to_regclass('public.' || t) IS NULL THEN
      CONTINUE;
    END IF;
    EXECUTE format('ALTER TABLE public.%I REPLICA IDENTITY FULL', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = t
        AND policyname = 'anon_read_ops'
    ) THEN
      EXECUTE format(
        'CREATE POLICY anon_read_ops ON public.%I FOR SELECT TO anon USING (true)',
        t
      );
    END IF;
  END LOOP;
END
$$;
