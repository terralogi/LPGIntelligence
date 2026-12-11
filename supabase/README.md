# Supabase layer — Edge Functions, SQL, Realtime

Django remains the system of record (Postgres tables, GraphQL API). Supabase
adds what Django shouldn't do in-process:

| Concern | Implementation |
|---|---|
| M-Pesa async callbacks | `functions/mpesa-callback` (Daraja → payment row + order status) |
| Nightly ops digest | `functions/daily-digest` + `migrations/002_cron.sql` (pg_cron → notifications) |
| Scoped Realtime | `migrations/001_realtime.sql` (publication + claim-scoped RLS) + frontend `useRealtimeRefresh` |
| Primary database | Hosted Supabase Postgres via `DATABASE_URL` (see backend `.env.example`) |

```
Daraja ──POST──▶ mpesa-callback ──writes──▶ payments ──Realtime──▶ dashboard refetch
pg_cron ──POST──▶ daily-digest ──writes──▶ notifications ──Realtime──▶ bell + card
Django ──GraphQL──▶ reads everything (unchanged)
```

## Local development (all verified 2026-11-25)

```bash
supabase start                        # local stack: :54321 API, :54323 Studio, :54322 DB
# migrate Django tables onto it, then apply realtime SQL
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres \
  docker compose exec web python manage.py migrate
PGPASSWORD=postgres psql -h 127.0.0.1 -p 54322 -U postgres -d postgres \
  -f supabase/migrations/001_realtime.sql
# serve + smoke-test the functions
supabase functions serve mpesa-callback daily-digest --env-file ./supabase/.env.local
curl -X POST http://127.0.0.1:54321/functions/v1/mpesa-callback \
  -H 'Content-Type: application/json' \
  -d @supabase/functions/mpesa-callback/sample.json
```

## Deploy to hosted Supabase

```bash
supabase link --project-ref <ref>     # once
supabase db push                      # 001_realtime + 002_cron (run AFTER Django migrate)
supabase functions deploy mpesa-callback daily-digest --no-verify-jwt
# ^ mpesa-callback MUST skip JWT verify: Daraja can't send Bearer tokens.
# Abuse is contained by CheckoutRequestID idempotency + unknown-order 404s.
# Dashboard → Settings → Vault: create `supabase_url` + `supabase_anon_key`
# secrets so pg_cron can invoke daily-digest.
# The cron job is created immediately, but it will fail until daily-digest is
# deployed and both Vault secrets exist.
# Realtime: set SUPABASE_JWT_SECRET on the Django service (same value as
# Dashboard → Project Settings → API → JWT Secret). Without it the
# `realtimeToken` GraphQL field returns null and clients stay on refetch.
```

Then point Django at it: `DATABASE_URL=postgresql://postgres.<ref>:<pw>@aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require`
(port 6543 = Supavisor pooler for app servers; 5432 direct for migrations).

## Rules for writing Edge Functions against Django tables

Django `auto_now_add` / `auto_now` / field `default=` are **Python-level** —
direct SQL inserts must supply these columns explicitly or Postgres raises
NOT NULL violations. This bit us twice during verification (fail-fast is good).
Every function insert must include: `created_at`, `updated_at`, plus all
`blank=True` text columns it touches (`body`, `link_url`, `notes`,
`mpesa_receipt`, …) and non-nullable flags (`is_read`, …).

## Realtime security

`001_realtime.sql` publishes the ops tables and enables scoped RLS:

- `anon` has **no SELECT access** to operational tables.
- `authenticated` clients only see rows matching their JWT claims.
- Required claims: `role=authenticated`, `vendor_id`, `distributor_id`,
  `is_staff`, and `app_roles` (JSON array, e.g. `["admin"]`).
- Django (`postgres` table owner) and `service_role` bypass RLS.

The frontend must present a **Supabase-signed JWT** with those claims.
The anon key alone intentionally receives no Realtime events.

### JWT bridge

Django (which owns the user, memberships and vendor/distributor profiles)
mints the Realtime token:

1. `core.auth.issue_supabase_token()` signs an HS256 JWT with the project's
   **JWT secret**, adding `vendor_id`, `distributor_id`, `is_staff` and
   `app_roles`.
2. The GraphQL query `realtimeToken` exposes it to the authenticated caller.
3. The Next.js route `/api/realtime-token` exchanges the httpOnly Django
   cookie for that token server-side (the secret never reaches the browser).
4. `useRealtimeRefresh` calls `supabase.realtime.setAuth(token)` before
   subscribing, and re-mints it every 45 minutes.

Set the secret on Django: `SUPABASE_JWT_SECRET=<project JWT secret>` (Dashboard
→ Project Settings → API → JWT Secret; local default
`super-secret-jwt-token-with-at-least-32-characters-long`). Optionally tune
`SUPABASE_REALTIME_TOKEN_TTL` (default 3600). Leave the secret blank to keep
Realtime off — screens still work via normal GraphQL refetch.

The vendor PWA and the notifications card now mount `useRealtimeRefresh`, so
order/payment/inventory/notification changes trigger an Apollo refetch. An
anonymous or anon-key client still receives nothing — populate a vendor or
distributor profile (or make the user staff) for rows to stream.
