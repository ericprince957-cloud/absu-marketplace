import type { Metadata } from "next";
import Link from "next/link";
import { Bell, Heart, House, ReceiptText } from "lucide-react";
import { Alert } from "@/components/ui/feedback";
import { Card, PageHeader, Stat } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { getProfile, getRoles, requireUser } from "@/lib/auth";
import { countMyOrders, countMySaved, countUnreadNotifications } from "@/lib/data/counts";
import { first } from "@/lib/utils";
export const metadata: Metadata = { title: "Overview" };
export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser("/dashboard");
  const sp = await searchParams;
  const [profile, orders, saved, unread, roles] = await Promise.all([getProfile(user.id), countMyOrders(user.id), countMySaved(user.id), countUnreadNotifications(user.id), getRoles(user.id)]);
  const isSeller = roles.includes("seller");
  const name = profile?.full_name?.split(" ")[0] ?? "there";
  const profileIncomplete = !profile?.phone && !profile?.whatsapp;
  return <>
    <PageHeader title={isSeller ? "My store" : `Hi, ${name}`} description={isSeller ? "Your campus store and account at a glance." : "Your account at a glance."} actions={isSeller ? <LinkButton href="/seller">Manage store</LinkButton> : undefined} />
    <div className="min-w-0 space-y-5 sm:space-y-6">
      {first(sp.verified) ? <Alert tone="success" title="Email verified">Your account is active. Welcome to ABSU Marketplace.</Alert> : null}
      {profileIncomplete ? <Alert tone="info" title="Complete your contact details">Your phone number is used for account support and important order updates. It is not shown publicly to buyers or sellers. <Link href="/dashboard/profile" className="font-semibold underline">Update your profile</Link>.</Alert> : null}
      <div className="grid min-w-0 grid-cols-1 gap-3 min-[420px]:grid-cols-3 sm:gap-4">
        <Stat label="Orders" value={orders} /><Stat label="Saved" value={saved} /><Stat label="Unread" value={unread} />
      </div>
      <Card className="grid min-w-0 gap-2 sm:grid-cols-3 sm:gap-3">
        <LinkButton href="/dashboard/orders" variant="outline" className="w-full min-w-0 whitespace-normal"><ReceiptText className="size-4 shrink-0" aria-hidden /> My orders</LinkButton>
        <LinkButton href="/dashboard/saved" variant="outline" className="w-full min-w-0 whitespace-normal"><Heart className="size-4 shrink-0" aria-hidden /> Saved products</LinkButton>
        <LinkButton href="/dashboard/saved-accommodation" variant="outline" className="w-full min-w-0 whitespace-normal"><House className="size-4 shrink-0" aria-hidden /> Saved accommodation</LinkButton>
        <LinkButton href="/dashboard/notifications" variant="outline" className="w-full min-w-0 whitespace-normal"><Bell className="size-4 shrink-0" aria-hidden /> Notifications</LinkButton>
      </Card>
    </div>
  </>;
}
