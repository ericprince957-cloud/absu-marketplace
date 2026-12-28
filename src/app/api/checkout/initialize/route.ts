import { NextResponse, type NextRequest } from "next/server";
import { getUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSiteUrl } from "@/lib/site-url";
import { generateMarketplaceReference } from "@/lib/paystack/reference";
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
  if (!user?.email || !user.email_confirmed_at) return NextResponse.json({ error: "Verify your email and log in before checkout." }, { status: 401 });
  if (!isPaystackConfigured()) return NextResponse.json({ error: "Secure checkout is temporarily unavailable." }, { status: 503 });

  const body = await request.json().catch(() => ({}));
  const productId = String(body.product_id ?? "");
  const quantity = Number(body.quantity);
  const address = String(body.delivery_address ?? "").trim();
  const note = String(body.note ?? "").trim().slice(0, 300);
  if (!/^[0-9a-f-]{36}$/i.test(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 100 || address.length < 5 || address.length > 250) {
    return NextResponse.json({ error: "Check the product, quantity and delivery address." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: product } = await supabase.from("products")
    .select("id,seller_id,title,price,quantity,status")
    .eq("id", productId).maybeSingle();
  if (!product || product.status !== "approved") return NextResponse.json({ error: "This product is no longer available." }, { status: 404 });
  if (product.seller_id === user.id) return NextResponse.json({ error: "You cannot buy your own product." }, { status: 400 });
  if (quantity > product.quantity) return NextResponse.json({ error: "There is not enough stock for that quantity." }, { status: 409 });

  const admin = createAdminClient();
  const { data: payout } = await admin.from("seller_payout_accounts")
    .select("paystack_subaccount_code,status")
    .eq("user_id", product.seller_id).maybeSingle();
  if (!payout || payout.status !== "active" || !payout.paystack_subaccount_code) {
    return NextResponse.json({ error: "This seller is completing payout setup. Please try another product or come back later." }, { status: 409 });
  }

  const { data: orderId, error: orderError } = await supabase.rpc("place_order", {
    p_product_id: productId,
    p_quantity: quantity,
    p_note: note || null,
    p_delivery_address: address,
  });
  if (orderError || !orderId) {
    const message = orderError?.message ?? "";
    if (message.includes("out_of_stock")) return NextResponse.json({ error: "This product has just sold out or the quantity changed." }, { status: 409 });
    if (message.includes("seller_payout_not_ready")) return NextResponse.json({ error: "This seller is completing payout setup. Please try again later." }, { status: 409 });
    if (message.includes("own_product")) return NextResponse.json({ error: "You cannot buy your own product." }, { status: 400 });
    console.error("[checkout] place_order failed:", message);
    return NextResponse.json({ error: "We could not reserve this order. Please try again." }, { status: 500 });
  }

  const amountKobo = Math.round(Number(product.price) * quantity * 100);
  const reference = generateMarketplaceReference();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const { error: paymentError } = await admin.from("payments").insert({
    user_id: user.id,
    reference,
    amount_kobo: amountKobo,
    currency: "NGN",
    status: "pending",
    purpose: "marketplace_order",
    order_id: orderId,
    seller_id: product.seller_id,
    product_subtotal_kobo: amountKobo,
    expires_at: expiresAt,
  });
  if (paymentError) {
    await admin.rpc("release_order_reservation", { p_order_id: orderId });
    console.error("[checkout] payment row insert failed:", paymentError.message);
    return NextResponse.json({ error: "We could not start payment. Please try again." }, { status: 500 });
  }

  const platformCommissionKobo = Math.round(amountKobo * 0.10);
  const { error: commissionError } = await admin.from("marketplace_commissions").insert({
    order_id: orderId,
    seller_id: product.seller_id,
    buyer_id: user.id,
    product_subtotal_kobo: amountKobo,
    commission_rate_bps: 1000,
    platform_commission_kobo: platformCommissionKobo,
    seller_earnings_kobo: amountKobo - platformCommissionKobo,
    paystack_fee_kobo: 0,
    net_platform_commission_kobo: platformCommissionKobo,
    status: "pending",
    paystack_reference: reference,
  });
  if (commissionError) {
    await admin.rpc("release_marketplace_order", { p_reference: reference, p_failure_status: "failed", p_raw: { error: commissionError.message } });
    console.error("[checkout] pending commission insert failed:", commissionError.message);
    return NextResponse.json({ error: "We could not prepare the commission record. Please try again." }, { status: 500 });
  }

  const { data: commission } = await admin.from("marketplace_commissions").select("id").eq("order_id", orderId).maybeSingle();
  if (commission) {
    await admin.from("marketplace_commission_events").insert({
      commission_id: commission.id,
      actor_id: null,
      from_status: null,
      to_status: "pending",
      note: "Order created and stock reserved; awaiting Paystack payment confirmation.",
    });
  }

  const siteUrl = await getSiteUrl();
  try {
    const init = await initializeTransaction({
      email: user.email,
      amountKobo,
      reference,
      callbackUrl: siteUrl + "/api/paystack/callback",
      cancelUrl: siteUrl + "/dashboard/orders?payment=cancelled",
      userId: user.id,
      purpose: "marketplace_order",
      orderId,
      subaccount: payout.paystack_subaccount_code,
    });
    return NextResponse.json({ authorization_url: init.authorization_url, reference });
  } catch (error) {
    await admin.rpc("release_marketplace_order", { p_reference: reference, p_failure_status: "failed", p_raw: { error: error instanceof Error ? error.message : "Paystack initialization failed" } });
    console.error("[checkout] Paystack initialization failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Paystack checkout could not be started. Your stock reservation has been released; please try again." }, { status: 502 });
  }
}
