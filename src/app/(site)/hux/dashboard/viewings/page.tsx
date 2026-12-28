import { redirect } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/card";
import { requireUser, getRoles } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { updatePropertyViewingStatus } from "@/app/(site)/hux/actions";

export const metadata = { title: "Property viewing requests", robots: { index: false } };

export default async function HuxViewingsPage() {
  const user = await requireUser("/hux/dashboard/viewings");
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) redirect("/dashboard");
  const supabase = await createClient();
  const { data: viewings } = await supabase.from("property_viewing_requests")
    .select("id,listing_id,customer_id,requested_for,note,status,created_at,accommodation_listings(title,neighbourhood)")
    .eq("agent_id", user.id).order("requested_for", { ascending: true }).limit(100);
  return <div className="space-y-5"><PageHeader title="Viewing requests" description="Confirm, reschedule or decline physical property inspections." />
    {viewings?.length ? <div className="space-y-3">{viewings.map((item) => <Card key={item.id} className="space-y-3"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-bold text-stone-950">{(item.accommodation_listings as {title?:string}|null)?.title ?? "Property viewing"}</h2><p className="text-xs text-stone-500">{(item.accommodation_listings as {neighbourhood?:string}|null)?.neighbourhood ?? ""}</p></div><span className="text-xs font-bold capitalize text-brand-800">{item.status}</span></div><p className="text-sm text-stone-700">Requested for: {new Date(item.requested_for).toLocaleString("en-NG")}</p>{item.note ? <p className="text-sm text-stone-600">{item.note}</p> : null}
      {["requested","rescheduled"].includes(item.status) ? <div className="flex flex-wrap gap-2">{["confirmed","rescheduled","declined"].map((status) => <form key={status} action={updatePropertyViewingStatus}><input type="hidden" name="request_id" value={item.id} /><input type="hidden" name="status" value={status} /><button className="h-9 rounded-lg border border-stone-200 px-3 text-xs font-bold capitalize">{status}</button></form>)}</div> : null}
      {item.status === "confirmed" ? <form action={updatePropertyViewingStatus}><input type="hidden" name="request_id" value={item.id} /><input type="hidden" name="status" value="completed" /><button className="h-9 rounded-lg bg-emerald-700 px-3 text-xs font-bold text-white">Mark completed</button></form> : null}
    </Card>)}</div> : <p className="rounded-2xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-600">No viewing requests yet.</p>}
  </div>;
}
