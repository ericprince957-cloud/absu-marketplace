import Link from "next/link";
import { redirect } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/card";
import { requireUser, getRoles } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/utils";
import { updateHuxPropertyAvailability } from "../actions";

export const metadata = { title: "My accommodation listings", robots: { index: false } };

const labels: Record<string,string> = {
  available:"Available", limited:"Limited availability", pending_inspection:"Pending inspection",
  rented:"Rented", sold:"Sold", unconfirmed:"Unconfirmed",
};

export default async function HuxPropertiesPage({ searchParams }: { searchParams: Promise<{ duplicate?: string; existing?: string; submitted?: string }> }) {
  const user = await requireUser("/hux/dashboard/properties");
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) redirect("/dashboard");
  const supabase = await createClient();
  const [{ data: properties }, { data: viewCounts }] = await Promise.all([
    supabase.from("accommodation_listings")
      .select("id,title,neighbourhood,campus,listing_type,rent_amount,payment_period,status,availability_status,last_confirmed_at,next_confirmation_at,created_at")
      .eq("owner_id", user.id).order("created_at", { ascending: false }),
    supabase.rpc("hux_listing_view_counts"),
  ]);
  const viewsByListing = new Map<string, number>((viewCounts ?? []).map((row: { listing_id: string; views_count: number }) => [row.listing_id, Number(row.views_count)] as [string, number]));
  const params = await searchParams;
  const existing = properties?.find((item) => item.id === params.existing);

  return (
    <div className="space-y-5">
      <PageHeader title="My properties" description="Keep your accommodation listings accurate. Mark a property rented or sold as soon as it is no longer available." />
      {params.duplicate ? <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"><strong>Possible duplicate prevented.</strong> This property already exists in your account. Update or reactivate the existing listing instead of creating another one. {existing ? <Link href={"/lodges/" + existing.id} className="ml-1 font-bold underline">Open listing</Link> : null}</div> : null}
      {params.submitted ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">Your listing was submitted for admin review.</p> : null}
      <div className="flex justify-end"><Link href="/lodges/new" className="inline-flex h-11 items-center rounded-full bg-brand-800 px-5 text-sm font-bold text-white">Add property</Link></div>
      {properties?.length ? <div className="space-y-3">{properties.map((item) => {
        const availability = item.availability_status ?? "unconfirmed";
        const available = ["available","limited","pending_inspection"].includes(availability);
        return <Card key={item.id} className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold text-stone-950">{item.title}</h2><p className="mt-1 text-xs text-stone-500">{item.neighbourhood} · {item.campus} · {item.listing_type.replaceAll("_"," ")}</p><p className="mt-2 font-semibold text-brand-900">{formatNaira(Number(item.rent_amount))} / {item.payment_period}</p><p className="mt-1 text-xs font-semibold text-brand-700">{viewsByListing.get(item.id) ?? 0} property views</p></div><div className="text-right"><span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold capitalize text-stone-700">{item.status}</span><p className="mt-2 text-xs font-semibold text-stone-600">{(item.availability_status ? (labels[availability] ?? availability) : "Needs first confirmation")}</p></div></div>
          <div className="text-xs text-stone-500">Last confirmed: {item.last_confirmed_at ? new Date(item.last_confirmed_at).toLocaleDateString("en-NG") : "Not confirmed yet"}{item.next_confirmation_at ? " · Next reminder: " + new Date(item.next_confirmation_at).toLocaleDateString("en-NG") : ""}</div>
          {item.status === "approved" ? <div className="flex flex-wrap gap-2 border-t border-stone-100 pt-3"><Link href={"/hux/dashboard/properties/" + item.id + "/edit"} className="inline-flex h-9 items-center rounded-lg border border-stone-200 px-3 text-xs font-semibold text-stone-700">Edit details</Link>
            {available ? <Link href={"/lodges/" + item.id} className="inline-flex h-9 items-center rounded-lg border border-stone-200 px-3 text-xs font-bold">View public listing</Link> : null}
            <form action={updateHuxPropertyAvailability}><input type="hidden" name="listing_id" value={item.id} /><input type="hidden" name="availability_status" value="available" /><button className="h-9 rounded-lg bg-emerald-700 px-3 text-xs font-bold text-white">Confirm available</button></form>
            <form action={updateHuxPropertyAvailability}><input type="hidden" name="listing_id" value={item.id} /><input type="hidden" name="availability_status" value="limited" /><button className="h-9 rounded-lg border border-amber-300 px-3 text-xs font-bold text-amber-900">Limited availability</button></form>
            <form action={updateHuxPropertyAvailability}><input type="hidden" name="listing_id" value={item.id} /><input type="hidden" name="availability_status" value="rented" /><button className="h-9 rounded-lg border border-stone-200 px-3 text-xs font-bold text-stone-700">Mark rented</button></form>
            <form action={updateHuxPropertyAvailability}><input type="hidden" name="listing_id" value={item.id} /><input type="hidden" name="availability_status" value="sold" /><button className="h-9 rounded-lg border border-stone-200 px-3 text-xs font-bold text-stone-700">Mark sold</button></form>
          </div> : <p className="text-xs text-stone-500">This listing is awaiting admin review. You can manage availability after approval.</p>}
        </Card>;
      })}</div> : <div className="rounded-2xl border border-dashed border-stone-300 p-10 text-center"><h2 className="font-bold text-stone-900">No properties yet</h2><p className="mt-1 text-sm text-stone-600">Your accommodation listings will appear here.</p></div>}
    </div>
  );
}
