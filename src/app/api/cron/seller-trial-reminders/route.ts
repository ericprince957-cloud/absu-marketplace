import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/** Daily trusted job: create one in-app reminder at 14, 7 and 2 days before trial expiry. */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  if (!secret || authorization !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("notify_seller_trial_expiries");
  if (error) {
    console.error("[cron] seller trial reminders failed:", error.message);
    return NextResponse.json({ error: "Reminder job failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, remindersCreated: Number(data ?? 0) }, {
    headers: { "Cache-Control": "no-store" },
  });
}
