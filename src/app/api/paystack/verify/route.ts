import { NextResponse, type NextRequest } from "next/server";
import { getUser } from "@/lib/auth";
import { isPaystackConfigured } from "@/lib/paystack/client";
import { isMembershipReference, isHuxReference, isMarketplaceReference } from "@/lib/paystack/reference";
import { processMembershipPayment } from "@/lib/paystack/process";
import { processHuxSubscriptionPayment } from "@/lib/paystack/process-hux";
import { processMarketplacePayment } from "@/lib/paystack/process-marketplace";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const headers = { "Cache-Control": "no-store" };
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  if (!isPaystackConfigured()) return NextResponse.json({ error: "Payments are not configured." }, { status: 503 });

  const reference = request.nextUrl.searchParams.get("reference");
  if (isMarketplaceReference(reference)) {
    const outcome = await processMarketplacePayment(reference, user.id);
    return NextResponse.json({ outcome }, { headers });
  }
  if (isHuxReference(reference)) {
    const outcome = await processHuxSubscriptionPayment(reference, user.id);
    return NextResponse.json({ outcome }, { headers });
  }
  if (!isMembershipReference(reference)) return NextResponse.json({ error: "Invalid payment reference." }, { status: 400 });
  const outcome = await processMembershipPayment(reference);
  return NextResponse.json({ outcome }, { headers });
}
