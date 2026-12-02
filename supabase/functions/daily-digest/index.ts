import { createClient } from "jsr:@supabase/supabase-js@2";

/**
 * Nightly ops digest — scheduled by pg_cron (supabase/migrations/002_cron.sql).
 *
 * Computes the morning-dispatch picture and inserts rows into `notifications`
 * (read by the dashboard over GraphQL + Supabase Realtime):
 *   - unpaid / partially-paid orders
 *   - missing (lost) cylinders
 *   - cylinders overdue for 5-year re-qualification
 *   - routes still in draft/optimised for today
 *
 * Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY. Returns a JSON summary.
 * Safe to run repeatedly — it inserts a fresh digest each run (dashboard
 * shows the latest unread per severity).
 */

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
};

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) {
    console.error("missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
    return json(500, { error: "function not configured" });
  }
  const db = createClient(url, serviceKey);
  const today = new Date().toISOString().slice(0, 10);

  const [unpaid, missing, overdue, routes] = await Promise.all([
    db.from("orders").select("id", { count: "exact", head: true }).in("payment_status", [
      "unpaid",
      "partial",
    ]).neq("status", "cancelled"),
    db.from("cylinders").select("id", { count: "exact", head: true }).eq("status", "lost"),
    db.from("cylinders").select("id", { count: "exact", head: true })
      .neq("status", "condemned")
      .or(`last_inspection_date.is.null,last_inspection_date.lt.${fiveYearsAgo()}`),
    db.from("delivery_routes").select("id", { count: "exact", head: true })
      .eq("route_date", today).in("status", ["draft", "optimised"]),
  ]);

  const findings = [
    {
      key: "unpaid",
      count: unpaid.count ?? 0,
      severity: (unpaid.count ?? 0) > 0 ? "warning" : "info",
      title: `${unpaid.count ?? 0} orders unpaid or partially paid`,
      body: "Collect before dispatch — see Payments.",
      link_url: "/payments",
    },
    {
      key: "missing",
      count: missing.count ?? 0,
      severity: (missing.count ?? 0) > 0 ? "critical" : "info",
      title: `${missing.count ?? 0} cylinders missing (lost)`,
      body: "BCRM accountability at risk — triage in Cylinders.",
      link_url: "/cylinders",
    },
    {
      key: "overdue",
      count: overdue.count ?? 0,
      severity: (overdue.count ?? 0) > 0 ? "warning" : "info",
      title: `${overdue.count ?? 0} cylinders overdue for re-qualification`,
      body: "5-year inspection cycle — schedule at the filling plant.",
      link_url: "/cylinders",
    },
    {
      key: "routes",
      count: routes.count ?? 0,
      severity: "info",
      title: `${routes.count ?? 0} routes awaiting dispatch today`,
      body: "Dispatch from Routes before the morning window closes.",
      link_url: "/routes",
    },
  ];

  // NOTE: created_at/updated_at are Django auto_now_add/auto_now fields
  // (application-level) — direct SQL inserts must supply them explicitly.
  const now = new Date().toISOString();
  const rows = findings
    .filter((f) => f.severity !== "info" || f.count > 0)
    .map((f) => ({
      severity: f.severity,
      title: f.title,
      body: f.body,
      link_url: f.link_url,
      is_read: false,
      created_at: now,
      updated_at: now,
    }));
  if (rows.length > 0) {
    const { error } = await db.from("notifications").insert(rows);
    if (error) {
      console.error("notifications insert failed:", error.message);
      return json(500, { error: "digest insert failed" });
    }
  }

  return json(200, {
    ok: true,
    date: today,
    summary: Object.fromEntries(findings.map((f) => [f.key, f.count])),
    notified: rows.length,
  });
});

function fiveYearsAgo(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 5);
  return d.toISOString().slice(0, 10);
}
