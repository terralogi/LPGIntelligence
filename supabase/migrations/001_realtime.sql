-- 001_realtime.sql — Supabase Realtime with scoped RLS.
--
-- Security model:
--   * anon has NO select access to operational tables.
--   * authenticated users can read only rows matching their JWT claims.
--   * Django (postgres table owner) and service_role bypass RLS.
--
-- Required JWT claims for Realtime clients:
--   role            = "authenticated"
--   vendor_id       = "<vendor pk>"       (optional)
--   distributor_id  = "<distributor pk>"  (optional)
--   is_staff        = true | false
--   app_roles       = ["admin", ...]      (json array)
--
-- The frontend must present a Supabase-signed JWT with these claims.
-- The anon key alone intentionally receives no Realtime events.

-- ── Claim helpers ─────────────────────────────────────────────────────────

create or replace function public.lpg_is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((auth.jwt() ->> 'is_staff')::boolean, false)
      or coalesce(((auth.jwt() -> 'app_roles') ? 'admin'), false);
$$;

create or replace function public.lpg_vendor_id()
returns bigint
language sql
stable
set search_path = ''
as $$
  select nullif(auth.jwt() ->> 'vendor_id', '')::bigint;
$$;

create or replace function public.lpg_distributor_id()
returns bigint
language sql
stable
set search_path = ''
as $$
  select nullif(auth.jwt() ->> 'distributor_id', '')::bigint;
$$;

-- ── Realtime publication ──────────────────────────────────────────────────

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
end $$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'orders',
    'order_items',
    'payments',
    'inventory_transfers',
    'inventory_transfer_items',
    'cylinder_inventory',
    'delivery_routes',
    'route_stops',
    'notifications'
  ]
  loop
    if to_regclass('public.' || t) is null then
      continue;
    end if;

    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;

    execute format('alter table public.%I replica identity full', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon', t);
    execute format('revoke all on table public.%I from public', t);
    execute format('grant select on table public.%I to authenticated', t);
    execute format('grant all on table public.%I to service_role', t);
  end loop;
end $$;

grant usage, select on all sequences in schema public to service_role;

-- ── Scoped policies ───────────────────────────────────────────────────────

drop policy if exists lpg_realtime_notifications on public.notifications;
create policy lpg_realtime_notifications on public.notifications
  for select to authenticated
  using (public.lpg_is_admin());

drop policy if exists lpg_realtime_orders on public.orders;
create policy lpg_realtime_orders on public.orders
  for select to authenticated
  using (
    public.lpg_is_admin()
    or vendor_id = public.lpg_vendor_id()
    or distributor_id = public.lpg_distributor_id()
  );

drop policy if exists lpg_realtime_order_items on public.order_items;
create policy lpg_realtime_order_items on public.order_items
  for select to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_items.order_id
        and (
          public.lpg_is_admin()
          or o.vendor_id = public.lpg_vendor_id()
          or o.distributor_id = public.lpg_distributor_id()
        )
    )
  );

drop policy if exists lpg_realtime_payments on public.payments;
create policy lpg_realtime_payments on public.payments
  for select to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = payments.order_id
        and (
          public.lpg_is_admin()
          or o.vendor_id = public.lpg_vendor_id()
          or o.distributor_id = public.lpg_distributor_id()
        )
    )
  );

drop policy if exists lpg_realtime_inventory_transfers on public.inventory_transfers;
create policy lpg_realtime_inventory_transfers on public.inventory_transfers
  for select to authenticated
  using (
    public.lpg_is_admin()
    or from_vendor_id = public.lpg_vendor_id()
    or to_vendor_id = public.lpg_vendor_id()
    or from_distributor_id = public.lpg_distributor_id()
    or to_distributor_id = public.lpg_distributor_id()
  );

drop policy if exists lpg_realtime_inventory_transfer_items on public.inventory_transfer_items;
create policy lpg_realtime_inventory_transfer_items on public.inventory_transfer_items
  for select to authenticated
  using (
    exists (
      select 1
      from public.inventory_transfers t
      where t.id = inventory_transfer_items.transfer_id
        and (
          public.lpg_is_admin()
          or t.from_vendor_id = public.lpg_vendor_id()
          or t.to_vendor_id = public.lpg_vendor_id()
          or t.from_distributor_id = public.lpg_distributor_id()
          or t.to_distributor_id = public.lpg_distributor_id()
        )
    )
  );

drop policy if exists lpg_realtime_cylinder_inventory on public.cylinder_inventory;
create policy lpg_realtime_cylinder_inventory on public.cylinder_inventory
  for select to authenticated
  using (
    public.lpg_is_admin()
    or vendor_id = public.lpg_vendor_id()
    or distributor_id = public.lpg_distributor_id()
  );

drop policy if exists lpg_realtime_delivery_routes on public.delivery_routes;
create policy lpg_realtime_delivery_routes on public.delivery_routes
  for select to authenticated
  using (
    public.lpg_is_admin()
    or distributor_id = public.lpg_distributor_id()
  );

drop policy if exists lpg_realtime_route_stops on public.route_stops;
create policy lpg_realtime_route_stops on public.route_stops
  for select to authenticated
  using (
    public.lpg_is_admin()
    or vendor_id = public.lpg_vendor_id()
    or exists (
      select 1
      from public.delivery_routes r
      where r.id = route_stops.route_id
        and r.distributor_id = public.lpg_distributor_id()
    )
  );
