import { redirect } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/card";
import { requireUser, getRoles } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { replyToPropertyEnquiry } from "@/app/(site)/hux/actions";

export const metadata = { title: "Property enquiries", robots: { index: false } };

export default async function HuxEnquiriesPage() {
  const user = await requireUser("/hux/dashboard/enquiries");
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) redirect("/dashboard");
  const supabase = await createClient();
  const { data: enquiries } = await supabase.from("property_enquiries")
    .select("id,listing_id,customer_id,message,agent_response,preferred_contact,status,created_at,accommodation_listings(title,neighbourhood)")
    .eq("agent_id", user.id).order("created_at", { ascending: false }).limit(100);
  return <div className="space-y-5"><PageHeader title="Customer enquiries" description="Reply to students through ABSU Trade. Their personal contact details stay private." />
    {enquiries?.length ? <div className="space-y-3">{enquiries.map((item) => <Card key={item.id} className="space-y-3">
      <div className="flex justify-between gap-3"><div><h2 className="font-bold text-stone-950">{(item.accommodation_listings as {title?:string}|null)?.title ?? "Accommodation enquiry"}</h2><p className="text-xs text-stone-500">{(item.accommodation_listings as {neighbourhood?:string}|null)?.neighbourhood ?? ""} · {new Date(item.created_at).toLocaleString("en-NG")}</p></div><span className="text-xs font-bold capitalize text-brand-800">{item.status}</span></div>
      <p className="text-sm leading-6 text-stone-700">{item.message}</p>
      {item.agent_response ? <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-3"><p className="text-xs font-bold text-emerald-800">Your reply</p><p className="mt-1 text-sm text-emerald-950">{item.agent_response}</p></div> : null}
      {item.status !== "closed" ? <form action={replyToPropertyEnquiry} className="space-y-2 border-t border-stone-100 pt-3"><input type="hidden" name="enquiry_id" value={item.id} /><label className="block text-sm font-semibold">Reply to customer<textarea name="agent_response" required minLength={2} maxLength={1500} defaultValue={item.agent_response ?? ""} rows={3} className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-100 p-3 font-normal text-stone-900 placeholder:text-stone-500 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20" /></label><button className="cyber-button h-10 rounded-xl px-4 text-xs font-bold">Send reply through ABSU Trade</button></form> : null}
    </Card>)}</div> : <p className="rounded-2xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-600">No enquiries yet.</p>}
  </div>;
}
