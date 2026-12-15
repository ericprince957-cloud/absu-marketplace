import type { Metadata } from "next";
import Link from "next/link";
import { AccommodationGrid } from "@/components/accommodation/accommodation-grid";
import { Button, LinkButton } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/card";
import { filterControl } from "@/components/ui/field";
import { campusNames, listAccommodation, listingTypeNames } from "@/lib/data/accommodation";
import { first } from "@/lib/utils";

export const metadata: Metadata = { title: "Student accommodation", description: "Find rooms, bed spaces and lodges around ABSU campuses." };

export default async function AccommodationPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams;
  const campus = first(p.campus) ?? "";
  const type = first(p.type) ?? "";
  const period = first(p.period) ?? "";
  const max = first(p.max) ?? "";
  const area = (first(p.area) ?? "").slice(0, 80);
  const listings = await listAccommodation({ campus, type, period, max: Number(max), area });
  const label = "text-xs font-semibold text-stone-600";

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Accommodation"
        description="Rooms, bed spaces and lodges around ABSU Uturu, Aba and Umuahia."
        actions={<><LinkButton href="/accommodation/manage" variant="outline">My listings</LinkButton><LinkButton href="/accommodation/new">+ Post</LinkButton></>}
      />
      <form method="get" className="grid grid-cols-2 gap-3 rounded-2xl bg-white p-3 sm:grid-cols-3 sm:p-4">
        <label className={label}>Campus
          <select name="campus" defaultValue={campus} className={`${filterControl} mt-1`}><option value="">All campuses</option>{Object.entries(campusNames).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
        </label>
        <label className={label}>Type
          <select name="type" defaultValue={type} className={`${filterControl} mt-1`}><option value="">All types</option>{Object.entries(listingTypeNames).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
        </label>
        <label className={label}>Neighbourhood
          <input name="area" defaultValue={area} placeholder="Search area" className={`${filterControl} mt-1`} />
        </label>
        <label className={label}>Maximum budget (₦)
          <input name="max" type="number" min="0" inputMode="numeric" defaultValue={max} placeholder="Any" className={`${filterControl} mt-1`} />
        </label>
        <label className={label}>Payment period
          <select name="period" defaultValue={period} className={`${filterControl} mt-1`}><option value="">Any period</option><option value="yearly">Yearly</option><option value="semester">Per semester</option><option value="monthly">Monthly</option><option value="one_time">One-time</option></select>
        </label>
        <Button type="submit" className="self-end">Apply filters</Button>
      </form>

      {listings.length ? (
        <AccommodationGrid listings={listings} />
      ) : (
        <div className="rounded-2xl bg-white p-10 text-center">
          <h2 className="font-semibold">No accommodation listings yet</h2>
          <p className="mt-1 text-sm text-stone-500">Be among the first to post a room, lodge or bed space.</p>
          <Link href="/accommodation/new" className="mt-4 inline-flex text-sm font-semibold text-brand-800 underline">Post a listing</Link>
        </div>
      )}
      <p className="rounded-2xl bg-amber-50 p-4 text-xs leading-5 text-amber-900">Safety: inspect the accommodation and confirm the advertiser has authority to rent it before making any payment. ABSU Trade does not collect rent or guarantee property ownership.</p>
    </div>
  );
}
