import { NextResponse, type NextRequest } from "next/server";
import { getRoles, getUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/site-url";
import { generateHuxReference } from "@/lib/paystack/reference";
import { initializeTransaction, isPaystackConfigured } from "@/lib/paystack/client";

export const dynamic = "force-dynamic";

function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try { return new URL(origin).host === host; } catch { return false; }
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const user = await getUser();
  if (!user?.email || !user.email_confirmed_at) return NextResponse.json({ error: "Verify your email and log in first." }, { status: 401 });
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) return NextResponse.json({ error: "This account is not registered as a Hux Agent." }, { status: 403 });
  if (!isPaystackConfigured()) return NextResponse.json({ error: "Paystack payments are not configured." }, { status: 503 });

  const supabase = await createClient();
  const [{ data: agent }, { data: pendingPayment }] = await Promise.all([
    supabase.from("hux_agents").select("verification_status").eq("user_id", user.id).maybeSingle(),
    supabase.from("payments").select("id").eq("user_id", user.id).eq("purpose", "hux_subscription").eq("status", "pending").gt("created_at", new Date(Date.now() - 20 * 60 * 1000).toISOString()).limit(1),
  ]);
  if (agent?.verification_status !== "verified") return NextResponse.json({ error: "Your Hux Agent verification must be approved before subscribing." }, { status: 403 });
  if (pendingPayment?.length) return NextResponse.json({ error: "A Hux subscription payment is already pending. Complete it or wait 20 minutes before starting another." }, { status: 409 });

  const reference = generateHuxReference();
  const admin = createAdminClient();
  const { error: paymentError } = await admin.from("payments").insert({
    user_id: user.id,
    reference,
    amount_kobo: 150000,
    currency: "NGN",
    status: "pending",
    purpose: "hux_subscription",
  });
  if (paymentError) {
    console.error("[hux] create pending payment failed:", paymentError.message);
    return NextResponse.json({ error: "We could not start your subscription. Please try again." }, { status: 500 });
  }

  const siteUrl = await getSiteUrl();
  try {
    const init = await initializeTransaction({
      email: user.email,
      amountKobo: 150000,
      reference,
      callbackUrl: siteUrl + "/api/paystack/callback",
      cancelUrl: siteUrl + "/hux/dashboard?payment=cancelled",
      userId: user.id,
      purpose: "hux_subscription",
    });
    return NextResponse.json({ authorization_url: init.authorization_url, reference });
  } catch (error) {
    console.error("[hux] Paystack initialization failed:", error instanceof Error ? error.message : "unknown");
    await admin.from("payments").update({ status: "failed", updated_at: new Date().toISOString() }).eq("reference", reference);
    return NextResponse.json({ error: "Paystack is unavailable right now. Please try again." }, { status: 502 });
  }
}
