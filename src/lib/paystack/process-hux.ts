import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyTransaction } from "@/lib/paystack/client";

export type HuxPaymentOutcome = "applied" | "duplicate" | "failed" | "pending" | "rejected" | "error";

export async function processHuxSubscriptionPayment(reference: string, expectedUserId?: string): Promise<HuxPaymentOutcome> {
  let tx;
  try {
    tx = await verifyTransaction(reference);
  } catch (error) {
    console.error("[hux] Paystack verification failed:", error instanceof Error ? error.message : "unknown");
    return "error";
  }
  if (tx.reference !== reference) return "rejected";

  const admin = createAdminClient();
  const { data: payment, error: paymentError } = await admin.from("payments")
    .select("id,user_id,amount_kobo,currency,status,purpose")
    .eq("reference", reference)
    .maybeSingle();
  if (paymentError || !payment || payment.purpose !== "hux_subscription") return "rejected";
  if (expectedUserId && payment.user_id !== expectedUserId) return "rejected";
  if (payment.status === "success") return "duplicate";

  if (tx.status === "failed" || tx.status === "abandoned") {
    await admin.from("payments").update({ status: tx.status, raw: tx, updated_at: new Date().toISOString() }).eq("id", payment.id);
    return "failed";
  }
  if (tx.status !== "success") return "pending";

  const metadataUserId = tx.metadata?.user_id ?? null;
  if (tx.amount !== 150000 || tx.currency !== "NGN" || (metadataUserId && metadataUserId !== payment.user_id)) {
    await admin.from("payments").update({
      status: "failed",
      raw: { ...tx, absu_review_reason: "Hux subscription amount, currency or user mismatch" },
      updated_at: new Date().toISOString(),
    }).eq("id", payment.id);
    return "rejected";
  }

  const { data, error } = await admin.rpc("apply_hux_subscription_payment", {
    p_reference: reference,
    p_amount_kobo: tx.amount,
    p_currency: tx.currency,
    p_paystack_transaction_id: String(tx.id),
    p_paid_at: tx.paid_at ?? new Date().toISOString(),
    p_metadata_user_id: metadataUserId,
    p_raw: tx,
  });
  if (error) {
    console.error("[hux] apply subscription payment failed:", error.message);
    return "error";
  }
  const row = (Array.isArray(data) ? data[0] : data) as { duplicate?: boolean } | null;
  return row?.duplicate ? "duplicate" : "applied";
}
