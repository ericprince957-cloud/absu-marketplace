import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { processMarketplacePayment } from "@/lib/paystack/process-marketplace";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const admin = createAdminClient();
  const cutoff = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { data, error } = await admin.from("payments")
    .select("reference")
    .eq("purpose", "marketplace_order")
    .eq("status", "pending")
    .lt("created_at", cutoff)
    .limit(100);
  if (error) return NextResponse.json({ error: "query_failed" }, { status: 500 });
  const outcomes: string[] = [];
  for (const payment of data ?? []) outcomes.push(await processMarketplacePayment(payment.reference));
  return NextResponse.json({ ok: true, checked: outcomes.length, outcomes });
}
