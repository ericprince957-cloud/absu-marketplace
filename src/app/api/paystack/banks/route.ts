import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { isPaystackConfigured, listNigerianBanks } from "@/lib/paystack/client";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  if (!isPaystackConfigured()) return NextResponse.json({ error: "Bank verification is not configured." }, { status: 503 });
  try {
    const banks = await listNigerianBanks();
    return NextResponse.json({ banks: banks.filter((bank) => bank.active !== false && bank.currency === "NGN") }, { headers: { "Cache-Control": "private, max-age=3600" } });
  } catch (error) {
    console.error("[paystack] bank list failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "We could not load Nigerian banks." }, { status: 502 });
  }
}
