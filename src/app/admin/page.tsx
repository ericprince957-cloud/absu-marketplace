import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Stat } from "@/components/ui/card";
import { Alert } from "@/components/ui/feedback";
import { membership } from "@/config/site";
import { createClient } from "@/lib/supabase/server";
import { formatNaira, koboToNaira } from "@/lib/utils";
import type { AdminStats } from "@/types";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
  const supabase = await createClient();
  const [{ data, error }, pendingResult] = await Promise.all([
    supabase.rpc("admin_stats"),
    supabase.from("accommodation_listings").select("id,title,neighbourhood,rent_amount", { count: "exact" }).eq("status", "pending").order("created_at", { ascending: true }).limit(4),
  ]);
  if (error) console.error("[admin] admin_stats failed:", error.message);
  const s = (Array.isArray(data) ? data[0] : data) as AdminStats | null;

  return (
    <>
      <PageHeader title="Platform statistics" description="Live numbers from the database." />
      {!s ? (
        <Alert tone="error" title="Statistics unavailable">Could not load statistics. Check that the admin_stats() database function exists.</Alert>
      ) : (
        <div className="space-y-8">
          {pendingResult.count ? (
            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-amber-950">Accommodation awaiting review</h2><p className="mt-1 text-sm text-amber-900">{pendingResult.count} pending post(s) need moderation.</p></div><Link href="/admin/accommodations" className="rounded-full bg-brand-700 px-4 py-2 text-xs font-bold text-white">Review posts</Link></div>
              <ul className="mt-3 divide-y divide-amber-200">{(pendingResult.data ?? []).map((item) => <li key={item.id} className="flex items-center justify-between gap-3 py-2 text-sm"><span className="font-medium text-amber-950">{item.title} · {item.neighbourhood}</span><span className="shrink-0 font-semibold text-amber-900">{formatNaira(Number(item.rent_amount))}</span></li>)}</ul>
            </section>
          ) : null}
          {s.pending_applications > 0 ? (
            <Alert tone="warning" title="Seller applications need attention">
              {s.pending_applications} seller application(s) are waiting for your review.
            </Alert>
          ) : null}

          <section>
            <h2 className="mb-3 text-lg font-bold">People</h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <Stat label="Registered" value={s.users} />
              <Stat label="Verified" value={s.verified_users} />
              <Stat label="Sellers" value={s.sellers} />
              <Stat label="Free spots left" value={s.free_slots_remaining} hint={`of ${membership.freeSlotLimit}`} />
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-bold">Seller access revenue</h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <Stat label="Lifetime-free sellers" value={s.free_members} />
              <Stat label="Paid sellers" value={s.paid_members} />
              <Stat label="Membership revenue" value={formatNaira(koboToNaira(s.revenue_kobo))} />
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-bold">Marketplace</h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <Stat label="Products" value={s.products_total} />
              <Stat label="Orders" value={s.orders_total} />
              <Stat label="Completed orders" value={s.orders_completed} />
            </div>
          </section>
        </div>
      )}
    </>
  );
}
