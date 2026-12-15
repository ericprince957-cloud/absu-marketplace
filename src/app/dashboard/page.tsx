import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { MembershipCard } from "@/components/membership/membership-card";
import { Alert } from "@/components/ui/feedback";
import { PageHeader, Stat } from "@/components/ui/card";
import { getMembership, getProfile, requireUser } from "@/lib/auth";
import { countMyOrders, countMySaved, countUnreadNotifications } from "@/lib/data/counts";
import { getFreeSlotsRemaining } from "@/lib/data/membership";
import { first } from "@/lib/utils";
export const metadata: Metadata = { title: "Overview" };
export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser("/dashboard");
  const sp = await searchParams;
  const [profile, info, orders, saved, unread, slots] = await Promise.all([getProfile(user.id), getMembership(user.id), countMyOrders(user.id), countMySaved(user.id), countUnreadNotifications(user.id), getFreeSlotsRemaining()]);
  const name = profile?.full_name?.split(" ")[0] ?? "there";
  const profileIncomplete = !profile?.phone && !profile?.whatsapp;
  return <>
    <PageHeader title={`Hi, ${name}`} description="Your account at a glance." />
    <div className="min-w-0 space-y-5 sm:space-y-6">
      {first(sp.verified) ? <Alert tone="success" title="Email verified">Your account is active. Welcome to ABSU Marketplace.</Alert> : null}
      {profileIncomplete ? <Alert tone="info" title="Add your phone number">Sellers and buyers contact each other by WhatsApp or phone. <Link href="/dashboard/profile" className="font-semibold underline">Complete your profile</Link>.</Alert> : null}
      <MembershipCard info={info} slotsRemaining={slots} />
      <div className="grid min-w-0 grid-cols-1 gap-3 min-[420px]:grid-cols-3 sm:gap-4">
        <Stat label="Orders" value={orders} /><Stat label="Saved" value={saved} /><Stat label="Unread" value={unread} />
      </div>
      <MenuGroup title="Account" links={[["/dashboard/profile", "Manage profile"], ["/dashboard/membership", "Membership"], ["/dashboard/orders", "My orders"], ["/dashboard/saved", "Saved products"], ["/dashboard/notifications", "Notifications"]]} />
      <MenuGroup title="Selling and accommodation" links={[["/seller", "Sell on ABSU Trade"], ["/accommodation/new", "Post accommodation"], ["/accommodation/manage", "My accommodation listings"]]} />
      <MenuGroup title="Support" links={[["/about", "About ABSU Trade"], ["/contact", "Contact and support"]]} />
    </div>
  </>;
}

function MenuGroup({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <section>
      <h2 className="mb-2 px-1 text-[13px] font-medium text-stone-500">{title}</h2>
      <ul className="divide-y divide-stone-100 rounded-2xl bg-white px-4">
        {links.map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="flex min-h-13 items-center justify-between gap-3 text-sm font-medium text-stone-900">
              {label}
              <ChevronRight className="size-4 text-stone-400" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
