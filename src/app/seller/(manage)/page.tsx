import type { Metadata } from "next";
import { LinkButton } from "@/components/ui/button";
import { Card, PageHeader, Stat } from "@/components/ui/card";
import { Alert } from "@/components/ui/feedback";
import { getMembership, requireUser } from "@/lib/auth";
import { listSellerOrders } from "@/lib/data/orders";
import { listSellerProducts } from "@/lib/data/products";
import { formatNaira } from "@/lib/utils";
import { MembershipRequired } from "@/components/membership/membership-required";
import { sellerActivationNudgeEnabled } from "@/flags";
import { createClient } from "@/lib/supabase/server";
import { updateOwnAccommodation } from "./actions";

export const metadata: Metadata = { title: "Overview" };

export default async function SellerOverviewPage() {
  const user = await requireUser("/seller");
  const supabase = await createClient();
  const [products, orders, membership, showActivationNudge, accommodationResult] = await Promise.all([
    listSellerProducts(user.id),
    listSellerOrders(user.id),
    getMembership(user.id),
    sellerActivationNudgeEnabled(),
    supabase.from("accommodation_listings").select("id,title,status,rent_amount,payment_period,expires_at,spaces").eq("owner_id", user.id).order("created_at", { ascending: false }),
  ]);
  const accommodations = accommodationResult.data ?? [];

  const live = products.filter((p) => p.status === "approved").length;
  const pendingReview = products.filter((p) => p.status === "pending").length;
  const rejected = products.filter((p) => p.status === "rejected").length;
  const newOrders = orders.filter((o) => o.status === "pending").length;
  const revenue = orders.filter((o) => o.status === "completed").reduce((sum, o) => sum + Number(o.total), 0);

  return (
    <>
      <PageHeader
        title="My store"
        description="Manage your products, orders and accommodation listings."
        actions={<LinkButton href="/seller/products/new">Add product</LinkButton>}
      />
      <div className="space-y-6">
        {!membership.hasAccess ? <MembershipRequired action="list products" /> : null}
        {showActivationNudge && membership.hasAccess && live === 0 && pendingReview === 0 ? (
          <Card className="flex flex-col gap-3 border border-gold-400/50 bg-gold-50 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-sm font-bold text-stone-950">Your shop is ready for its first listing.</p>
              <p className="text-sm text-stone-700">Students are already browsing ABSU Trade. Add your first product or service so they can discover what you offer.</p>
            </div>
            <LinkButton href="/seller/products/new">Publish first listing</LinkButton>
          </Card>
        ) : null}
        {rejected > 0 ? <Alert tone="error" title={`${rejected} listing${rejected > 1 ? "s were" : " was"} rejected`}>Open My products to read the moderator note and fix them.</Alert> : null}

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Stat label="Live products" value={live} />
          <Stat label="In review" value={pendingReview} />
          <Stat label="New orders" value={newOrders} />
          <Stat label="Completed sales" value={formatNaira(revenue)} />
        </div>

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-bold text-stone-950">My accommodation</h2><LinkButton href="/lodges/new" variant="outline">Post accommodation</LinkButton></div>
          {accommodations.length ? <div className="space-y-3">{accommodations.map((item) => <article key={item.id} className="rounded-2xl border border-stone-200 bg-white p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-bold text-stone-900">{item.title}</h3><p className="mt-1 text-xs text-stone-500">{formatNaira(Number(item.rent_amount))} / {item.payment_period} · {item.spaces ?? 1} space(s)</p></div><span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold capitalize text-stone-700">{item.status}</span></div><p className="mt-2 text-xs text-stone-500">Expires {new Date(item.expires_at).toLocaleDateString("en-NG")}</p><div className="mt-3 flex flex-wrap gap-2">{item.status === "approved" ? <form action={updateOwnAccommodation}><input type="hidden" name="id" value={item.id} /><input type="hidden" name="action" value="occupied" /><button className="rounded-full border border-stone-200 px-4 py-2 text-xs font-bold">Mark occupied</button></form> : null}{item.status === "approved" ? <form action={updateOwnAccommodation}><input type="hidden" name="id" value={item.id} /><input type="hidden" name="action" value="renew" /><button className="rounded-full bg-brand-700 px-4 py-2 text-xs font-bold text-white">Renew listing</button></form> : null}</div></article>)}</div> : <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-sm text-stone-600">You have not posted any accommodation yet.</p>}
        </section>
        <p className="text-xs text-stone-500">Store analytics are planned and will be added after the core marketplace workflows are stable.</p>
        <Card className="flex flex-wrap gap-3">
          <LinkButton href="/seller/products" variant="outline">Manage listings</LinkButton>
          <LinkButton href="/seller/orders" variant="outline">View orders</LinkButton>
          <LinkButton href="/seller/sales" variant="outline">Sales information</LinkButton>
        </Card>
      </div>
    </>
  );
}
