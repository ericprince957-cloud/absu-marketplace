import { NextResponse, type NextRequest } from "next/server";
import { getUser } from "@/lib/auth";
import { isPaystackConfigured } from "@/lib/paystack/client";
import { isMembershipReference } from "@/lib/paystack/reference";
import { processMembershipPayment } from "@/lib/paystack/process";

export const dynamic = "force-dynamic";

/**
 * Used by the in-page checkout. After the Paystack popup closes, the browser asks
 * THIS route whether the payment really went through. We ask Paystack's server
 * (amount + currency are checked inside processMembershipPayment), so a user
 * cannot fake "paid" from the browser. Safe to call repeatedly.
 */
export async function GET(request: NextRequest) {
  const headers = { "Cache-Control": "no-store" };
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401, headers });

  const reference = request.nextUrl.searchParams.get("reference");
  if (!isMembershipReference(reference) || !isPaystackConfigured()) {
    return NextResponse.json({ error: "Invalid payment reference." }, { status: 400, headers });
  }
  const outcome = await processMembershipPayment(reference);
  return NextResponse.json({ outcome }, { headers });
}
