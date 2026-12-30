import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { Listing } from "@/components/product/listing";
import { PageHeader } from "@/components/ui/card";
import { membership } from "@/config/site";
import { getFreeSlotsRemaining } from "@/lib/data/membership";

export const metadata: Metadata = {
  title: "Shop",
  description: "Shop products listed by students and sellers around Abia State University, Uturu.",
};

export default async function ShopPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [slots, params] = await Promise.all([getFreeSlotsRemaining(), searchParams]);
  return (
    <div className="space-y-5">
      <PageHeader title="Shop" description="Find what you need from people around your campus." />
      {slots !== null && slots > 0 ? (
        <div className="glass-panel flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-brand-900"><BadgeCheck className="size-5" /> {slots} of {membership.freeSlotLimit} free lifetime seller spaces remain.</p>
          <Link href="/seller/apply" className="text-sm font-bold text-brand-800 underline underline-offset-4">Become a seller</Link>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {[["All", "/shop"], ["Fashion", "/category/fashion"], ["Phones", "/category/phones-and-accessories"], ["Lodges", "/lodges"]].map(([label, href]) => (
          <Link key={label} href={href} className="rounded-full border border-stone-200 bg-white/70 px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:border-gold-400 hover:text-brand-500 focus-visible:outline-brand-400">{label}</Link>
        ))}
      </div>
      <Listing basePath="/shop" searchParams={params} />
    </div>
  );
}
