import { NextResponse, type NextRequest } from "next/server";
import { getUser } from "@/lib/auth";
import { isPaystackConfigured, resolveAccountNumber } from "@/lib/paystack/client";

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
  if (!user || !user.email_confirmed_at) return NextResponse.json({ error: "Verify your email and log in first." }, { status: 401 });
  if (!isPaystackConfigured()) return NextResponse.json({ error: "Bank verification is not configured." }, { status: 503 });
  const body = await request.json().catch(() => ({}));
  const bankCode = String(body.bank_code ?? "");
  const accountNumber = String(body.account_number ?? "");
  if (!bankCode || !/^\d{10}$/.test(accountNumber)) return NextResponse.json({ error: "Choose a bank and enter a valid 10-digit account number." }, { status: 400 });
  try {
    const resolved = await resolveAccountNumber(accountNumber, bankCode);
    return NextResponse.json({ account_name: resolved.account_name }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Paystack could not verify this account. Check the bank and account number." }, { status: 422 });
  }
}
