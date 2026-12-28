import { redirect } from "next/navigation";
import { Card, PageHeader, TableWrap, Td, Th } from "@/components/ui/card";
import { requireUser, getRoles } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { HuxSubscriptionButton } from "@/components/hux/hux-subscription-button";
import { formatNaira } from "@/lib/utils";

export const metadata = { title: "Hux Agent subscription", robots: { index: false } };

export default async function HuxSubscriptionPage() {
  const user = await requireUser("/hux/dashboard/subscription");
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) redirect("/dashboard");
  const supabase = await createClient();
  const [{ data: agent }, { data: subscriptions }, { data: payments }] = await Promise.all([
    supabase.from("hux_agents").select("verification_status").eq("user_id", user.id).maybeSingle(),
    supabase.from("hux_agent_subscriptions").select("id,status,period_start,period_end,amount_kobo,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(30),
    supabase.from("payments").select("reference,amount_kobo,status,created_at,paid_at").eq("user_id", user.id).eq("purpose", "hux_subscription").order("created_at", { ascending: false }).limit(30),
  ]);
  if (agent?.verification_status !== "verified") redirect("/hux/onboarding");
  // eslint-disable-next-line react-hooks/purity
  const current = (subscriptions ?? []).find((item) => item.status === "active" && new Date(item.period_end).getTime() > Date.now());
  return <div className="space-y-5">
    <PageHeader title="Hux Agent subscription" description="Your Hux Agent plan costs ₦1,500 for 30 days. Renewals extend from your current expiry date, so you do not lose unused time." />
    <Card className="space-y-3">
      {current ? <><p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Active subscription</p><h2 className="text-2xl font-bold text-stone-950">₦1,500 / 30 days</h2><p className="text-sm text-stone-600">Active until {new Date(current.period_end).toLocaleDateString("en-NG")}.</p><HuxSubscriptionButton label="Renew Hux Agent subscription" /></> : <><p className="text-xs font-bold uppercase tracking-wide text-amber-700">Subscription inactive</p><h2 className="text-2xl font-bold text-stone-950">₦1,500 / 30 days</h2><p className="text-sm text-stone-600">Activate or renew to publish properties and receive new enquiries.</p><HuxSubscriptionButton /></>}
    </Card>
    <Card className="p-0 sm:p-0"><h2 className="px-5 pt-5 text-lg font-bold">Subscription history</h2>{subscriptions?.length ? <TableWrap><thead><tr><Th>Date</Th><Th>Period</Th><Th>Amount</Th><Th>Status</Th></tr></thead><tbody>{subscriptions.map((item) => <tr key={item.id}><Td>{new Date(item.created_at).toLocaleDateString("en-NG")}</Td><Td>{new Date(item.period_start).toLocaleDateString("en-NG")} – {new Date(item.period_end).toLocaleDateString("en-NG")}</Td><Td>{formatNaira(Number(item.amount_kobo) / 100)}</Td><Td className="capitalize">{item.status}</Td></tr>)}</tbody></TableWrap> : <p className="p-5 text-sm text-stone-500">No subscription payments yet.</p>}</Card>
    <Card className="p-0 sm:p-0"><h2 className="px-5 pt-5 text-lg font-bold">Payment attempts</h2>{payments?.length ? <TableWrap><thead><tr><Th>Date</Th><Th>Reference</Th><Th>Amount</Th><Th>Status</Th></tr></thead><tbody>{payments.map((item) => <tr key={item.reference}><Td>{new Date(item.paid_at ?? item.created_at).toLocaleDateString("en-NG")}</Td><Td className="font-mono text-xs">{item.reference}</Td><Td>{formatNaira(Number(item.amount_kobo) / 100)}</Td><Td className="capitalize">{item.status}</Td></tr>)}</tbody></TableWrap> : <p className="p-5 text-sm text-stone-500">No payment attempts recorded.</p>}</Card>
  </div>;
}
