import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth";
import { formatNaira } from "@/lib/utils";
import { moderateAccommodation } from "./actions";

export const metadata: Metadata = { title: "Accommodation moderation" };

export default async function AdminAccommodationsPage() {
  await requireAdmin();
  const supabase = createAdminClient();
  const { data, error } = await supabase.from("accommodation_listings").select("id,title,description,campus,neighbourhood,listing_type,rent_amount,payment_period,contact_phone,created_at,spaces").eq("status", "pending").order("created_at", { ascending: true });
  if (error) console.error("[admin] pending accommodation query failed:", error.message);
  const items = data ?? [];
  return (
    <section className="space-y-5">
      <div><h1 className="text-2xl font-bold text-stone-950">Accommodation review</h1><p className="mt-1 text-sm text-stone-600">Approve suitable accommodation posts before they appear publicly.</p></div>
      {items.length ? <div className="space-y-4">{items.map((item) => <article key={item.id} className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold text-stone-950">{item.title}</h2><p className="mt-1 text-sm text-stone-600">{item.neighbourhood} · {item.campus} · {item.listing_type.replaceAll("_", " ")}</p></div><p className="font-display text-xl font-bold text-brand-900">{formatNaira(Number(item.rent_amount))} / {item.payment_period}</p></div>
        <p className="mt-3 text-sm leading-6 text-stone-700">{item.description}</p>
        <p className="mt-2 text-xs text-stone-500">Contact: {item.contact_phone} · Spaces: {item.spaces ?? 1} · Submitted {new Date(item.created_at).toLocaleDateString("en-NG")}</p>
        <div className="mt-4 flex flex-wrap gap-2">{[["approved","Approve"],["rejected","Reject"],["occupied","Mark occupied"],["archived","Archive"]].map(([status,label]) => <form key={status} action={moderateAccommodation}><input type="hidden" name="id" value={item.id} /><input type="hidden" name="status" value={status} /><button className={status === "approved" ? "rounded-full bg-brand-700 px-4 py-2 text-xs font-bold text-white" : "rounded-full border border-stone-200 px-4 py-2 text-xs font-bold text-stone-700"}>{label}</button></form>)}</div>
      </article>)}</div> : <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center"><h2 className="font-bold text-stone-900">No pending accommodation</h2><p className="mt-1 text-sm text-stone-600">New submissions will appear here.</p></div>}
    </section>
  );
}
