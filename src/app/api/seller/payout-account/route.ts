import { NextResponse, type NextRequest } from "next/server";
import { getRoles, getUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ensureSellerSubaccount } from "@/lib/paystack/subaccounts";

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
  if (!user?.email || !user.email_confirmed_at) return NextResponse.json({ error: "Please verify your email and log in." }, { status: 401 });
  const roles = await getRoles(user.id);
  if (!roles.includes("seller")) return NextResponse.json({ error: "Only approved sellers can add payout details." }, { status: 403 });

  const body = await request.json().catch(() => ({}));
  if (body.confirm_bank_details !== "yes") return NextResponse.json({ error: "Confirm your verified bank details." }, { status: 400 });
  const bankCode = String(body.bank_code ?? "");
  const accountNumber = String(body.account_number ?? "");
  const expectedAccountName = String(body.resolved_account_name ?? "");
  const supabase = await createClient();
  const [{ data: application }, { data: profile }] = await Promise.all([
    supabase.from("seller_applications").select("business_name,phone").eq("user_id", user.id).eq("status", "approved").maybeSingle(),
    supabase.from("profiles").select("full_name,phone").eq("id", user.id).maybeSingle(),
  ]);
  try {
    const payout = await ensureSellerSubaccount({
      userId: user.id,
      businessName: application?.business_name ?? profile?.full_name ?? "ABSU Trade Seller",
      contactName: profile?.full_name ?? "ABSU Trade Seller",
      contactEmail: user.email,
      contactPhone: application?.phone ?? profile?.phone ?? "",
      bankCode,
      accountNumber,
      expectedAccountName,
    });
    return NextResponse.json({
      bank_name: payout.bank_name,
      account_name: payout.account_name,
      account_number_last4: payout.account_number_last4,
      status: payout.status,
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "We could not create your payout account." }, { status: 422 });
  }
}
