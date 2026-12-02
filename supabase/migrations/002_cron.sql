-- 002_cron.sql — nightly ops digest via pg_cron + pg_net → Edge Function.
--
-- Run on Supabase (extensions preinstalled). NOT for local stock Postgres.
-- Requires the `daily-digest` Edge Function deployed and these Vault secrets:
--   supabase_url, supabase_anon_key  (used only to invoke the function;
--   the function itself runs with the service-role key server-side)
--
-- What it does: every day at 05:30 Africa/Nairobi (02:30 UTC) it POSTs to
-- /functions/v1/daily-digest, which computes missing/overdue cylinders,
-- unpaid orders and due routes, then inserts rows into `notifications`.

CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Supabase exposes project URL + anon key to pg_net through Vault.
-- Create them once in Dashboard → Project Settings → Vault (or SQL below
-- with your own values — never commit real keys).
-- SELECT vault.create_secret('https://<ref>.supabase.co', 'supabase_url');
-- SELECT vault.create_secret('<anon-key>', 'supabase_anon_key');

DO $digest$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'nightly-ops-digest') THEN
    PERFORM cron.schedule(
      'nightly-ops-digest',
      '30 2 * * *',  -- 02:30 UTC = 05:30 EAT, before the morning dispatch rush
      $cron$
      SELECT net.http_post(
        url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'supabase_url')
               || '/functions/v1/daily-digest',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'supabase_anon_key')
        ),
        body := '{}'::jsonb
      );
      $cron$
    );
  END IF;
END
$digest$;
