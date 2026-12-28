import { Heart } from "lucide-react";
import Link from "next/link";
import { PageHeader, Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/utils";
import { SaveAccommodationButton } from "@/components/hux/save-accommodation-button";

export const metadata = { title: "Saved accommodation", robots: { index: false } };

export default async function SavedAccommodationPage() {
  const user = await requireUser("/dashboard/saved-accommodation");
  const admin = createAdminClient();
  const supabase = await createClient();
  const { data: savedRows } = await admin.from("saved_accommodation_listings")
    .select("listing_id,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(200);
  const ids = (savedRows ?? []).map((row) => row.listing_id);
  const { data: listings } = ids.length ? await admin.from("accommodation_listings")
    .select("id,title,neighbourhood,campus,rent_amount,payment_period,status,availability_status,expires_at")
    .in("id", ids) : { data: [] };
  const byId = new Map((listings ?? []).map((item) => [item.id, item]));
  const { data: publicListings } = ids.length ? await supabase.from("accommodation_listings").select("id").in("id", ids) : { data: [] };
  const publicIds = new Set((publicListings ?? []).map((item) => item.id));
  return <div className="space-y-5">
    <PageHeader title="Saved accommodation" description="Keep properties you want to compare. Availability can change, so check the status before making plans." />
    {savedRows?.length ? <div className="grid gap-3 sm:grid-cols-2">{savedRows.map((row) => {
      const item = byId.get(row.listing_id);
      const available = Boolean(item && publicIds.has(item.id));
      return <Card key={row.listing_id} className="space-y-3">
        {item ? <><div><h2 className="font-bold text-stone-950">{item.title}</h2><p className="mt-1 text-xs text-stone-500">{item.neighbourhood} · {item.campus}</p><p className="mt-2 font-display text-xl font-bold text-brand-900">{formatNaira(Number(item.rent_amount))}<span className="ml-1 text-xs font-medium text-stone-500">/{item.payment_period}</span></p><p className={"mt-2 text-xs font-semibold " + (available ? "text-emerald-700" : "text-amber-700")}>{available ? "Currently listed as available" : "This listing is no longer available"}</p></div>{available ? <Link href={"/lodges/" + item.id} className="text-sm font-bold text-brand-700 underline">View property</Link> : null}</> : <p className="text-sm text-stone-600">This property is no longer available.</p>}
        <SaveAccommodationButton listingId={row.listing_id} initialSaved loggedIn />
      </Card>;
    })}</div> : <div className="rounded-2xl border border-dashed border-stone-300 p-10 text-center"><Heart className="mx-auto size-8 text-stone-400"/><h2 className="mt-3 font-bold text-stone-900">No saved properties yet</h2><p className="mt-1 text-sm text-stone-600">Save accommodation listings to compare them later.</p><Link href="/lodges" className="mt-4 inline-block text-sm font-bold text-brand-700 underline">Browse accommodation</Link></div>}
  </div>;
}
