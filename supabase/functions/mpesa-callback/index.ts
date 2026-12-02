import { createClient } from "jsr:@supabase/supabase-js@2";

/**
 * M-Pesa STK Push callback receiver (Safaricom Daraja API).
 *
 * Flow: Daraja → POST /functions/v1/mpesa-callback → find order by
 * AccountReference (= Order.order_number) → insert `payments` row →
 * recompute `orders.payment_status`. Idempotent on CheckoutRequestID.
 *
 * Env (Supabase secrets, never commit):
 *   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 *
 * Test locally:
 *   supabase functions serve mpesa-callback --env-file ./supabase/.env.local
 *   curl -X POST http://127.0.0.1:54321/functions/v1/mpesa-callback \
 *     -H "Content-Type: application/json" -d @supabase/functions/mpesa-callback/sample.json
 */

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
};

type CallbackItem = { Name: string; Value: string | number };

function itemsToMap(items: CallbackItem[] = []): Record<string, string | number> {
  return Object.fromEntries(items.map((i) => [i.Name, i.Value]));
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: "POST only" });

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) {
    console.error("missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
    return json(500, { error: "function not configured" });
  }
  const db = createClient(url, serviceKey);

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return json(400, { error: "invalid JSON" });
  }

  const cb = (payload as Record<string, Record<string, Record<string, unknown>>>)
    ?.Body?.stkCallback;
  if (!cb || typeof cb.ResultCode !== "number") {
    return json(400, { error: "not a Daraja stkCallback payload" });
  }

  const meta = itemsToMap(
    (cb.CallbackMetadata as { Item?: CallbackItem[] } | undefined)?.Item,
  );
  const orderNumber = String(meta.AccountReference ?? "");
  const receipt = String(meta.MpesaReceiptNumber ?? "");
  const amount = Number(meta.Amount ?? 0);
  const phone = String(meta.PhoneNumber ?? "");
  const checkoutId = String(cb.CheckoutRequestID ?? "");

  if (!orderNumber || !checkoutId) {
    return json(400, { error: "missing AccountReference or CheckoutRequestID" });
  }

  // Idempotency: same Daraja callback delivered twice.
  const { data: existing } = await db
    .from("payments")
    .select("id")
    .eq("notes", `checkout:${checkoutId}`)
    .limit(1);
  if (existing && existing.length > 0) {
    return json(200, { ok: true, deduped: true });
  }

  const { data: order, error: orderErr } = await db
    .from("orders")
    .select("id, order_number, total_amount_kes, delivery_fee_kes")
    .eq("order_number", orderNumber)
    .single();
  if (orderErr || !order) {
    console.error("order not found:", orderNumber, orderErr?.message);
    return json(404, { error: `unknown order ${orderNumber}` });
  }

  const success = cb.ResultCode === 0;
  // NOTE: created_at/updated_at are Django auto_now_add/auto_now fields
  // (application-level) — direct SQL inserts must supply them explicitly.
  const now = new Date().toISOString();
  const { error: payErr } = await db.from("payments").insert({
    transaction_id: receipt || `MPESA-${checkoutId.slice(0, 20)}`,
    order_id: order.id,
    payer_id: null,
    method: "mpesa",
    status: success ? "completed" : "failed",
    amount_kes: success ? amount : 0,
    mpesa_receipt: receipt,
    mpesa_phone: phone,
    paid_at: success ? now : null,
    notes: `checkout:${checkoutId}`,
    created_at: now,
    updated_at: now,
  });
  if (payErr) {
    console.error("payment insert failed:", payErr.message);
    return json(500, { error: "payment insert failed" });
  }

  // Recompute payment_status from completed payments (mirrors Django logic).
  const { data: paid } = await db
    .from("payments")
    .select("amount_kes")
    .eq("order_id", order.id)
    .eq("status", "completed");
  const totalPaid = (paid ?? []).reduce((s, p) => s + Number(p.amount_kes), 0);
  const grand = Number(order.total_amount_kes) + Number(order.delivery_fee_kes);
  const paymentStatus = totalPaid <= 0 ? "unpaid" : totalPaid >= grand ? "paid" : "partial";
  await db.from("orders").update({ payment_status: paymentStatus }).eq("id", order.id);

  return json(200, { ok: true, order: orderNumber, paymentStatus });
});
