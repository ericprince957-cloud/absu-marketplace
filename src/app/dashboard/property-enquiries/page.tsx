import { redirect } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "My property enquiries", robots: { index: false } };

export default async function CustomerPropertyEnquiriesPage() {
  const user = await requireUser("/dashboard/property-enquiries");
  const supabase = await createClient();
  const { data } = await supabase.from("property_enquiries")
    .select("id,message,agent_response,status,created_at,accommodation_listings(title,neighbourhood)")
    .eq("customer_id", user.id).order("created_at", { ascending: false }).limit(100);
  return <div className="space-y-5"><PageHeader title="My property enquiries" description="Track messages and replies from Hux Agents without sharing your private contact details." />
    {data?.length ? <div className="space-y-3">{data.map((item) => <Card key={item.id}><h2 className="font-bold text-stone-950">{(item.accommodation_listings as {title?:string}|null)?.title ?? "Accommodation enquiry"}</h2><p className="mt-1 text-xs text-stone-500">{(item.accommodation_listings as {neighbourhood?:string}|null)?.neighbourhood ?? ""} · {new Date(item.created_at).toLocaleString("en-NG")}</p><p className="mt-3 text-sm text-stone-700">{item.message}</p><p className="mt-2 text-xs font-bold capitalize text-brand-800">Status: {item.status}</p>{item.agent_response ? <div className="mt-3 rounded-xl bg-emerald-50 p-3"><p className="text-xs font-bold text-emerald-800">Agent reply</p><p className="mt-1 text-sm text-emerald-950">{item.agent_response}</p></div> : <p className="mt-2 text-xs text-stone-500">Waiting for the agent to reply.</p>}</Card>)}</div> : <p className="rounded-2xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-600">You have not sent any property enquiries yet.</p>}
  </div>;
}
