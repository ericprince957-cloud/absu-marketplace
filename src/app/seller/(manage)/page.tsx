import type { Metadata } from "next";
import { LinkButton } from "@/components/ui/button";
import { Card, PageHeader, Stat } from "@/components/ui/card";
import { Alert } from "@/components/ui/feedback";
import { requireUser } from "@/lib/auth";
import { listSellerOrders } from "@/lib/data/orders";
import { listSellerProducts } from "@/lib/data/products";
import { createClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/utils";
import { sellerActivationNudgeEnabled } from "@/flags";

export const metadata: Metadata = { title: "Overview" };

export default async function SellerOverviewPage() {
  const user = await requireUser("/seller");
  const supabase = await createClient();
  const [products, orders, showActivationNudge, payoutResult] = await Promise.all([
    listSellerProducts(user.id),
    listSellerOrders(user.id),
    sellerActivationNudgeEnabled(),
    supabase.from("seller_payout_accounts").select("status").eq("user_id", user.id).maybeSingle(),
  ]);

  const payoutReady = payoutResult.data?.status === "active";
  const live = products.filter((p) => p.status === "approved").length;
  const pendingReview = products.filter((p) => p.status === "pending").length;
  const rejected = products.filter((p) => p.status === "rejected").length;
  const newOrders = orders.filter((o) => o.status === "pending").length;
  const revenue = orders.filter((o) => o.status === "completed").reduce((sum, o) => sum + Number(o.total), 0);

  return (
    <>
      <PageHeader
        title="My store"
        description="Manage your products, orders and sales."
        actions={<LinkButton href="/seller/products/new">Add product</LinkButton>}
      />
      <div className="space-y-6">
        {!payoutReady ? (
          <Card className="glass-panel flex flex-col gap-3 border-amber-400/30 bg-amber-500/10 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-sm font-bold text-amber-700 dark:text-amber-200">Action needed: connect your payout bank account</p>
              <p className="text-sm text-amber-700 dark:text-amber-100">Your seller approval and existing listings are unchanged. Add and verify your bank details so buyers can complete purchases from your store and Paystack can route your 90% seller share.</p>
            </div>
            <LinkButton href="/seller/settings/payouts">Add bank details</LinkButton>
          </Card>
        ) : null}
        {showActivationNudge && live === 0 && pendingReview === 0 ? (
          <Card className="glass-panel flex flex-col gap-3 border-gold-400/40 bg-gold-500/10 sm:flex-row sm:items-center sm:justify-between">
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
