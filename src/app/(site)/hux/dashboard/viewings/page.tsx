import { redirect } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/card";
import { requireUser, getRoles } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Property viewing requests", robots: { index: false } };

export default async function HuxViewingsPage() {
  const user = await requireUser("/hux/dashboard/viewings");
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) redirect("/dashboard");
  const supabase = await createClient();
  const { data: viewings } = await supabase.from("property_viewing_requests")
    .select("id,listing_id,customer_id,requested_for,note,status,created_at,accommodation_listings(title,neighbourhood)")
    .eq("agent_id", user.id).order("requested_for", { ascending: true }).limit(100);
  return <div className="space-y-5"><PageHeader title="Viewing requests" description="Review and coordinate physical property inspections with interested students." />
    {viewings?.length ? <div className="space-y-3">{viewings.map((item) => <Card key={item.id} className="space-y-2"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-bold text-stone-950">{(item.accommodation_listings as {title?:string}|null)?.title ?? "Property viewing"}</h2><p className="text-xs text-stone-500">{(item.accommodation_listings as {neighbourhood?:string}|null)?.neighbourhood ?? ""}</p></div><span className="text-xs font-bold capitalize text-brand-800">{item.status}</span></div><p className="text-sm text-stone-700">Requested for: {new Date(item.requested_for).toLocaleString("en-NG")}</p>{item.note ? <p className="text-sm text-stone-600">{item.note}</p> : null}</Card>)}</div> : <p className="rounded-2xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-600">No viewing requests yet.</p>}
  </div>;
}
