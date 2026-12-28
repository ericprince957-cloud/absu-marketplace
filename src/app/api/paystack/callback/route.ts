import { NextResponse, type NextRequest } from "next/server";
import { isPaystackConfigured } from "@/lib/paystack/client";
import { isMembershipReference, isHuxReference, isMarketplaceReference } from "@/lib/paystack/reference";
import { processMembershipPayment, type ProcessOutcome } from "@/lib/paystack/process";
import { processHuxSubscriptionPayment, type HuxPaymentOutcome } from "@/lib/paystack/process-hux";
import { processMarketplacePayment, type MarketplacePaymentOutcome } from "@/lib/paystack/process-marketplace";

export const dynamic = "force-dynamic";

const OUTCOME_TO_FLAG: Record<ProcessOutcome, string> = {
  applied: "success", duplicate: "success", failed: "failed", abandoned: "cancelled",
  pending: "pending", rejected: "review", error: "pending",
};
const MARKETPLACE_OUTCOME_TO_FLAG: Record<MarketplacePaymentOutcome, string> = {
  applied: "success", duplicate: "success", failed: "failed", abandoned: "cancelled", pending: "pending", rejected: "review", error: "pending",
};
const HUX_OUTCOME_TO_FLAG: Record<HuxPaymentOutcome, string> = {
  applied: "success", duplicate: "success", failed: "failed", pending: "pending", rejected: "review", error: "pending",
};

export async function GET(request: NextRequest) {
  const reference = request.nextUrl.searchParams.get("reference") ?? request.nextUrl.searchParams.get("trxref");
  const to = (path: string, flag: string) => NextResponse.redirect(new URL(path + "?payment=" + flag, request.nextUrl.origin));
  if (!isPaystackConfigured()) return to("/hux/dashboard", "error");
  if (isMarketplaceReference(reference)) {
    const outcome = await processMarketplacePayment(reference);
    return to("/dashboard/orders", MARKETPLACE_OUTCOME_TO_FLAG[outcome]);
  }
  if (isHuxReference(reference)) {
    const outcome = await processHuxSubscriptionPayment(reference);
    return to("/hux/dashboard", HUX_OUTCOME_TO_FLAG[outcome]);
  }
  if (!isMembershipReference(reference)) return to("/dashboard/membership", "error");
  const outcome = await processMembershipPayment(reference);
  return to("/dashboard/membership", OUTCOME_TO_FLAG[outcome]);
}
