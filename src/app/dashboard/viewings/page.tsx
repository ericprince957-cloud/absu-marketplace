import { Card, PageHeader } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "My viewing requests", robots: { index: false } };

export default async function CustomerViewingRequestsPage() {
  const user = await requireUser("/dashboard/viewings");
  const supabase = await createClient();
  const { data } = await supabase.from("property_viewing_requests")
    .select("id,requested_for,note,status,created_at,accommodation_listings(title,neighbourhood)")
    .eq("customer_id", user.id).order("requested_for", { ascending: true }).limit(100);
  return <div className="space-y-5"><PageHeader title="My viewing requests" description="Check the status of your property inspections." />
    {data?.length ? <div className="space-y-3">{data.map((item) => <Card key={item.id}><h2 className="font-bold text-stone-950">{(item.accommodation_listings as {title?:string}|null)?.title ?? "Property viewing"}</h2><p className="mt-1 text-xs text-stone-500">{(item.accommodation_listings as {neighbourhood?:string}|null)?.neighbourhood ?? ""}</p><p className="mt-3 text-sm text-stone-700">Requested: {new Date(item.requested_for).toLocaleString("en-NG")}</p><p className="mt-1 text-xs font-bold capitalize text-brand-800">Status: {item.status}</p>{item.note ? <p className="mt-2 text-sm text-stone-600">{item.note}</p> : null}</Card>)}</div> : <p className="rounded-2xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-600">No viewing requests yet.</p>}
  </div>;
}
