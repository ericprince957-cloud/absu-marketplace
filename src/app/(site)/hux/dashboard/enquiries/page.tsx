import { redirect } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/card";
import { requireUser, getRoles } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Property enquiries", robots: { index: false } };

export default async function HuxEnquiriesPage() {
  const user = await requireUser("/hux/dashboard/enquiries");
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) redirect("/dashboard");
  const supabase = await createClient();
  const { data: enquiries } = await supabase.from("property_enquiries")
    .select("id,listing_id,customer_id,message,preferred_contact,status,created_at,accommodation_listings(title,neighbourhood)")
    .eq("agent_id", user.id).order("created_at", { ascending: false }).limit(100);
  return <div className="space-y-5"><PageHeader title="Customer enquiries" description="Messages from students interested in your accommodation. Keep conversations professional and update each enquiry's status." />
    {enquiries?.length ? <div className="space-y-3">{enquiries.map((item) => <Card key={item.id} className="space-y-2"><div className="flex justify-between gap-3"><div><h2 className="font-bold text-stone-950">{(item.accommodation_listings as {title?:string}|null)?.title ?? "Accommodation enquiry"}</h2><p className="text-xs text-stone-500">{(item.accommodation_listings as {neighbourhood?:string}|null)?.neighbourhood ?? ""} · {new Date(item.created_at).toLocaleString("en-NG")}</p></div><span className="text-xs font-bold capitalize text-brand-800">{item.status}</span></div><p className="text-sm leading-6 text-stone-700">{item.message}</p><p className="text-xs text-stone-500">Preferred contact: {item.preferred_contact}</p></Card>)}</div> : <p className="rounded-2xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-600">No enquiries yet.</p>}
  </div>;
}
