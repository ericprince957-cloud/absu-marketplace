import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const now = new Date();
  const nowIso = now.toISOString();
  const { data: due, error } = await admin.from("accommodation_listings")
    .select("id,owner_id,title,availability_status,last_confirmed_at,next_confirmation_at,reminder_stage,created_at")
    .eq("status", "approved")
    .in("availability_status", ["available","limited","pending_inspection"])
    .lte("next_confirmation_at", nowIso)
    .limit(500);
  if (error) {
    console.error("[cron] Hux availability query failed:", error.message);
    return NextResponse.json({ error: "query_failed" }, { status: 500 });
  }

  let reminders = 0;
  let hidden = 0;
  for (const listing of due ?? []) {
    const anchor = new Date(listing.last_confirmed_at ?? listing.created_at);
    const days = Math.floor((now.getTime() - anchor.getTime()) / 86400000);
    if (days >= 30) {
      const { error: updateError } = await admin.from("accommodation_listings").update({
        availability_status: "unconfirmed",
        next_confirmation_at: null,
      }).eq("id", listing.id);
      if (updateError) continue;
      await admin.from("accommodation_availability_events").insert({
        listing_id: listing.id, actor_id: listing.owner_id,
        previous_status: listing.availability_status, new_status: "unconfirmed",
      });
      await admin.from("notifications").insert({
        user_id: listing.owner_id,
        title: "Property hidden until availability is confirmed",
        body: listing.title + " has not been confirmed for 30 days and is now hidden from public search. Confirm it from your Hux dashboard to reactivate it.",
        link: "/hux/dashboard/properties",
      });
      hidden++;
      continue;
    }

    const stage = Number(listing.reminder_stage ?? 0);
    const schedule = [7,14,21,30];
    const threshold = schedule[Math.min(stage, 3)];
    if (days >= threshold && stage < 3) {
      await admin.from("notifications").insert({
        user_id: listing.owner_id,
        title: "Confirm your property availability",
        body: listing.title + " has been listed for " + days + " days. Confirm whether it is still available so students do not enquire about rented accommodation.",
        link: "/hux/dashboard/properties",
      });
      const nextThreshold = schedule[stage + 1];
      await admin.from("accommodation_listings").update({
        reminder_stage: stage + 1,
        next_confirmation_at: new Date(anchor.getTime() + nextThreshold * 86400000).toISOString(),
      }).eq("id", listing.id);
      reminders++;
    }
  }

  // Send one renewal reminder 7 days before expiry and preserve subscription history.
  const renewalCutoff = new Date(now.getTime() + 7 * 86400000).toISOString();
  const { data: renewals } = await admin.from("hux_agent_subscriptions")
    .select("id,user_id,period_end")
    .eq("status", "active")
    .gt("period_end", nowIso)
    .lte("period_end", renewalCutoff)
    .is("renewal_reminder_sent_at", null)
    .limit(500);
  for (const sub of renewals ?? []) {
    const { data: latest } = await admin.from("hux_agent_subscriptions")
      .select("id,period_end")
      .eq("user_id", sub.user_id)
      .eq("status", "active")
      .order("period_end", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (latest?.id !== sub.id) {
      // An earlier active row was superseded by an early renewal; do not send a false reminder.
      await admin.from("hux_agent_subscriptions").update({ renewal_reminder_sent_at: nowIso }).eq("id", sub.id);
      continue;
    }
    await admin.from("notifications").insert({
      user_id: sub.user_id,
      title: "Your Hux Agent subscription is expiring",
      body: "Your Hux Agent subscription expires on " + new Date(sub.period_end).toLocaleDateString("en-NG") + ". Renew to keep your public profile and listings active.",
      link: "/hux/dashboard/subscription",
    });
    await admin.from("hux_agent_subscriptions").update({ renewal_reminder_sent_at: nowIso }).eq("id", sub.id);
  }
  await admin.from("hux_agent_subscriptions").update({ status: "expired" })
    .eq("status", "active").lte("period_end", nowIso);

  return NextResponse.json({ ok: true, scanned: due?.length ?? 0, reminders, hidden, subscriptionReminders: renewals?.length ?? 0 });
}
