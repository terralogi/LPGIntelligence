# Supabase layer — Edge Functions, SQL, Realtime

Django remains the system of record (Postgres tables, GraphQL API). Supabase
adds what Django shouldn't do in-process:

| Concern | Implementation |
|---|---|
| M-Pesa async callbacks | `functions/mpesa-callback` (Daraja → payment row + order status) |
| Nightly ops digest | `functions/daily-digest` + `migrations/002_cron.sql` (pg_cron → notifications) |
| Live dashboard | `migrations/001_realtime.sql` (publication + RLS) + frontend `useRealtimeRefresh` |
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

RLS note: Django connects as superuser and bypasses RLS. Realtime clients use
the anon key, so `001_realtime.sql` grants `SELECT … USING (true)` on ops
tables. **MVP-loose: anyone with the anon key can read ops tables.** Tighten
with Supabase Auth (auth.uid()-scoped policies) before handling real vendor data.
