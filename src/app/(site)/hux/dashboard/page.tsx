import { redirect } from "next/navigation";
import Link from "next/link";
import { Card, PageHeader, Stat } from "@/components/ui/card";
import { requireUser, getRoles } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { HuxSubscriptionButton } from "@/components/hux/hux-subscription-button";

export const metadata = { title: "Hux Agent dashboard", robots: { index: false } };

export default async function HuxDashboardPage() {
  const user = await requireUser("/hux/dashboard");
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) redirect("/dashboard");
  const supabase = await createClient();
  const [{ data: agent }, { data: subscription }, { count: propertyCount }, { count: enquiryCount }, { count: viewingCount }, { data: viewCounts }] = await Promise.all([
    supabase.from("hux_agents").select("full_name,verification_status").eq("user_id", user.id).maybeSingle(),
    supabase.from("hux_agent_subscriptions").select("period_end").eq("user_id", user.id).eq("status", "active").gt("period_end", new Date().toISOString()).order("period_end", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("accommodation_listings").select("id", { count: "exact", head: true }).eq("owner_id", user.id),
    supabase.from("property_enquiries").select("id", { count: "exact", head: true }).eq("agent_id", user.id),
    supabase.from("property_viewing_requests").select("id", { count: "exact", head: true }).eq("agent_id", user.id),
    supabase.rpc("hux_listing_view_counts"),
  ]);
  const totalViews = (viewCounts ?? []).reduce((sum: number, row: { views_count: number }) => sum + Number(row.views_count), 0);
  if (!agent) redirect("/hux/onboarding");
  if (agent.verification_status !== "verified") redirect("/hux/onboarding");

  return (
    <div className="space-y-6">
      <PageHeader title={"Welcome, " + agent.full_name} description="Manage your accommodation listings, enquiries and professional profile." />
      {!subscription ? <Card className="space-y-3 border border-amber-200 bg-amber-50"><div><h2 className="font-bold text-amber-950">Activate your Hux Agent account</h2><p className="mt-1 text-sm text-amber-900">Your verification is approved. Pay ₦1,500 for 30 days to publish properties and receive enquiries.</p></div><HuxSubscriptionButton /></Card> : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 p-3"><p className="text-sm text-emerald-900">Subscription active until {new Date(subscription.period_end).toLocaleDateString("en-NG")}.</p><Link href="/hux/dashboard/subscription" className="text-sm font-bold text-emerald-900 underline">Manage subscription</Link></div>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4"><Stat label="My properties" value={propertyCount ?? 0} /><Stat label="Enquiries" value={enquiryCount ?? 0} /><Stat label="Viewing requests" value={viewingCount ?? 0} /><Stat label="Property views" value={totalViews} /></div>
      <div className="grid gap-3 sm:grid-cols-2">
        {subscription ? <Link href="/lodges/new" className="rounded-2xl border border-stone-200 bg-white p-5 hover:border-brand-300"><h2 className="font-bold text-stone-950">Add accommodation</h2><p className="mt-1 text-sm text-stone-600">Publish a new room, bed space or lodge.</p></Link> : <Link href="/hux/dashboard/subscription" className="rounded-2xl border border-dashed border-stone-300 p-5"><h2 className="font-bold text-stone-950">Activate subscription to publish</h2><p className="mt-1 text-sm text-stone-600">Complete your ₦1,500 / 30-day subscription first.</p></Link>}
        <Link href="/hux/dashboard/settings" className="rounded-2xl border border-stone-200 bg-white p-5 hover:border-brand-300"><h2 className="font-bold text-stone-950">Agent profile & settings</h2><p className="mt-1 text-sm text-stone-600">Manage your professional details and public contact visibility.</p></Link>
      </div>
    </div>
  );
}
