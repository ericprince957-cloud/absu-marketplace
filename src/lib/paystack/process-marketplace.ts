import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyTransaction } from "@/lib/paystack/client";

export type MarketplacePaymentOutcome = "applied" | "duplicate" | "failed" | "abandoned" | "pending" | "rejected" | "error";

export async function processMarketplacePayment(reference: string, expectedUserId?: string): Promise<MarketplacePaymentOutcome> {
  let tx;
  try {
    tx = await verifyTransaction(reference);
  } catch (error) {
    console.error("[marketplace] Paystack verification failed:", error instanceof Error ? error.message : "unknown");
    return "error";
  }
  if (tx.reference !== reference) return "rejected";

  const admin = createAdminClient();
  const { data: payment, error: paymentError } = await admin.from("payments")
    .select("id,user_id,amount_kobo,currency,status,purpose,order_id,seller_id,product_subtotal_kobo,created_at")
    .eq("reference", reference).maybeSingle();
  if (paymentError || !payment || payment.purpose !== "marketplace_order") return "rejected";
  if (expectedUserId && payment.user_id !== expectedUserId) return "rejected";
  if (payment.status === "success") return "duplicate";
  if ((payment.status === "failed" || payment.status === "abandoned") && tx.status === "success") {
    const { data: admins } = await admin.from("user_roles").select("user_id").eq("role", "admin");
    if (admins?.length) await admin.from("notifications").insert(admins.map((row: { user_id: string }) => ({
      user_id: row.user_id,
      title: "Late Paystack payment needs review",
      body: "A marketplace payment succeeded after its order reservation was released. Review reference " + reference + " and arrange a refund if required.",
      link: "/admin/payments",
    })));
    return "rejected";
  }

  if (tx.status === "failed" || tx.status === "abandoned" || tx.status === "reversed") {
    const failure = tx.status === "abandoned" ? "abandoned" : "failed";
    await admin.rpc("release_marketplace_order", { p_reference: reference, p_failure_status: failure, p_raw: tx });
    return failure;
  }

  if (tx.status !== "success") {
    const age = Date.now() - new Date(payment.created_at).getTime();
    if (age > 60 * 60 * 1000) {
      await admin.rpc("release_marketplace_order", { p_reference: reference, p_failure_status: "abandoned", p_raw: tx });
      return "abandoned";
    }
    return "pending";
  }

  const { data: payout } = await admin.from("seller_payout_accounts")
    .select("paystack_subaccount_code")
    .eq("user_id", payment.seller_id).maybeSingle();
  if (!payout?.paystack_subaccount_code) return "rejected";

  const expectedCommission = Math.round(Number(payment.product_subtotal_kobo) * 0.10);
  const expectedSellerShare = Number(payment.product_subtotal_kobo) - expectedCommission;
  if (tx.subaccount?.subaccount_code && tx.subaccount.subaccount_code !== payout.paystack_subaccount_code) {
    console.error("[marketplace] Paystack subaccount mismatch:", reference);
    return "rejected";
  }
  if (tx.subaccount?.percentage_charge !== undefined && Number(tx.subaccount.percentage_charge) !== 10) {
    console.error("[marketplace] Paystack platform percentage mismatch:", reference);
    return "rejected";
  }
  if (tx.fees_split?.subaccount !== undefined && Number(tx.fees_split.subaccount) !== expectedSellerShare) {
    console.error("[marketplace] Paystack seller split amount mismatch:", reference);
    return "rejected";
  }
  if (tx.fees_split?.integration !== undefined && tx.fees_split?.paystack !== undefined &&
      Number(tx.fees_split.integration) + Number(tx.fees_split.paystack) !== expectedCommission) {
    console.error("[marketplace] Paystack platform split / fee mismatch:", reference);
    return "rejected";
  }

  const metadataUserId = tx.metadata?.user_id ?? null;
  const metadataOrderId = tx.metadata?.order_id ?? null;
  if (tx.amount !== payment.amount_kobo || tx.currency !== "NGN" ||
      (metadataUserId && metadataUserId !== payment.user_id) ||
      (metadataOrderId && metadataOrderId !== payment.order_id)) {
    console.error("[marketplace] successful transaction mismatch; requires manual review:", reference);
    return "rejected";
  }

  const { data, error } = await admin.rpc("apply_marketplace_payment", {
    p_reference: reference,
    p_amount_kobo: tx.amount,
    p_currency: tx.currency,
    p_paystack_transaction_id: String(tx.id),
    p_paid_at: tx.paid_at ?? new Date().toISOString(),
    p_metadata_user_id: metadataUserId,
    p_metadata_order_id: metadataOrderId,
    p_paystack_fee_kobo: Number(tx.fees_split?.paystack ?? tx.fees ?? 0),
    p_raw: tx,
  });
  if (error) {
    console.error("[marketplace] commission ledger application failed:", error.message);
    return "error";
  }
  const row = (Array.isArray(data) ? data[0] : data) as { duplicate?: boolean } | null;
  return row?.duplicate ? "duplicate" : "applied";
}
