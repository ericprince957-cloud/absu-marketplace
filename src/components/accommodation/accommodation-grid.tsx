import Link from "next/link";
import { Building2, MapPin } from "lucide-react";
import { campusNames, listingTypeNames, periodNames, type AccommodationSummary } from "@/lib/data/accommodation";
import { formatNaira } from "@/lib/utils";

export function AccommodationGrid({ listings }: { listings: AccommodationSummary[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
      {listings.map((item) => (
        <li key={item.id}>
          <Link href={`/accommodation/${item.id}`} className="block h-full rounded-2xl bg-white p-2.5 transition active:scale-[0.99] sm:hover:shadow-md">
            <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-stone-100">
              {item.coverUrl ? (
                // Signed, short-lived URL from a private bucket.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.coverUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full place-items-center text-stone-300"><Building2 className="size-9" aria-hidden /></div>
              )}
              <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-brand-900">{listingTypeNames[item.listing_type] ?? "Accommodation"}</span>
            </div>
            <div className="px-1.5 pb-1 pt-3">
              <h3 className="line-clamp-2 font-sans text-sm font-semibold text-stone-900">{item.title}</h3>
              <p className="mt-1 flex items-center gap-1 text-xs text-stone-500"><MapPin className="size-3 shrink-0" aria-hidden />{item.neighbourhood}, {campusNames[item.campus] ?? item.campus}</p>
              <p className="mt-2 text-base font-extrabold text-stone-950">{formatNaira(Number(item.rent_amount))}<span className="ml-1 text-xs font-normal text-stone-500">/ {periodNames[item.payment_period] ?? item.payment_period}</span></p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
