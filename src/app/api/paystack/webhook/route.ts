import { NextResponse, type NextRequest } from "next/server";
import { isPaystackConfigured, getPaystackSecret } from "@/lib/paystack/client";
import { isMembershipReference, isHuxReference, isMarketplaceReference } from "@/lib/paystack/reference";
import { verifyWebhookSignature } from "@/lib/paystack/signature";
import { processMembershipPayment } from "@/lib/paystack/process";
import { processHuxSubscriptionPayment } from "@/lib/paystack/process-hux";
import { processMarketplacePayment } from "@/lib/paystack/process-marketplace";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isPaystackConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");
  if (!verifyWebhookSignature(rawBody, signature, getPaystackSecret())) return NextResponse.json({ error: "invalid_signature" }, { status: 401 });

  let event: { event?: string; data?: { reference?: string } };
  try { event = JSON.parse(rawBody); } catch { return NextResponse.json({ error: "invalid_json" }, { status: 400 }); }
  if (event.event !== "charge.success") return NextResponse.json({ received: true, ignored: event.event ?? "unknown" });

  const reference = event.data?.reference;
  if (isMarketplaceReference(reference)) {
    const outcome = await processMarketplacePayment(reference);
    if (outcome === "error") return NextResponse.json({ error: "temporary_failure" }, { status: 500 });
    return NextResponse.json({ received: true, outcome });
  }
  if (isHuxReference(reference)) {
    const outcome = await processHuxSubscriptionPayment(reference);
    if (outcome === "error") return NextResponse.json({ error: "temporary_failure" }, { status: 500 });
    return NextResponse.json({ received: true, outcome });
  }
  if (!isMembershipReference(reference)) return NextResponse.json({ received: true, ignored: "foreign_reference" });

  const outcome = await processMembershipPayment(reference);
  if (outcome === "error") return NextResponse.json({ error: "temporary_failure" }, { status: 500 });
  return NextResponse.json({ received: true, outcome });
}
