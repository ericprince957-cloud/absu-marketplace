import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, CheckCircle2, MapPin, Phone, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/utils";
import { ShareListingButton } from "@/components/product/share-listing-button";

type Params = Promise<{ id: string }>;
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params; const supabase = await createClient();
  const { data } = await supabase.from("accommodation_listings").select("title,neighbourhood").eq("id", id).maybeSingle();
  const description = data ? `View ${data.title} in ${data.neighbourhood} on ABSU Trade. Find accommodation around ABSU Uturu.` : "Find accommodation around ABSU Uturu on ABSU Trade.";
  return { title: data ? `${data.title} · ${data.neighbourhood}` : "Accommodation", description, alternates: { canonical: `/lodges/${id}` }, openGraph: { title: data ? `${data.title} · ABSU Trade` : "Accommodation · ABSU Trade", description, url: `/lodges/${id}`, type: "website" } };
}

export default async function LodgeDetailPage({ params }: { params: Params }) {
  const { id } = await params; const supabase = await createClient();
  const { data: item, error } = await supabase.from("accommodation_listings").select("*").eq("id", id).maybeSingle();
  if (error || !item) notFound();
  const phone = String(item.contact_phone ?? "").replace(/\D/g, "");
  const whatsappRaw = String(item.contact_whatsapp ?? item.contact_phone ?? "").replace(/\D/g, "");
  const whatsapp = whatsappRaw.startsWith("0") ? `234${whatsappRaw.slice(1)}` : whatsappRaw;
  const period = item.payment_period === "yearly" ? "year" : item.payment_period === "semester" ? "semester" : item.payment_period === "monthly" ? "month" : "one-time";
  const facilities = Array.isArray(item.facilities) ? item.facilities : [];
  const imagePath = Array.isArray(item.image_paths) ? item.image_paths[0] : null;
  const { data: signedImage } = imagePath ? await supabase.storage.from("accommodation-images").createSignedUrl(imagePath, 60 * 60) : { data: null };
  return (
    <div className="space-y-6 pb-24">
      <Link href="/lodges" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700"><ArrowLeft className="size-4" /> All accommodation</Link>
      <div className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
        <div className="space-y-5">
          <div role="img" aria-label={item.title} className="grid aspect-[16/10] place-items-center rounded-2xl bg-gradient-to-br from-brand-100 to-brand-50 text-brand-700" style={signedImage?.signedUrl ? { backgroundImage: `url("${signedImage.signedUrl}")`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>{signedImage?.signedUrl ? null : <span className="text-center"><span className="mx-auto grid size-16 place-items-center rounded-2xl bg-white/70"><MapPin className="size-8" /></span><span className="mt-3 block text-sm font-semibold">Accommodation in {item.neighbourhood}</span></span>}</div>
          <section className="rounded-2xl border border-stone-200 bg-white p-5"><h2 className="text-lg font-bold">Description</h2><p className="mt-3 whitespace-pre-line text-sm leading-7 text-stone-700">{item.description}</p></section>
          <section className="rounded-2xl border border-stone-200 bg-white p-5"><h2 className="font-bold">Facilities</h2><div className="mt-3 flex flex-wrap gap-2">{facilities.length ? facilities.map((f: string) => <span key={f} className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800">{f}</span>) : <p className="text-sm text-stone-500">Contact the advertiser for facility details.</p>}</div></section>
        </div>
        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6"><span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-800">{item.listing_type.replaceAll("_", " ")}</span><div className="mt-3 flex items-start justify-between gap-3"><h1 className="text-2xl font-bold text-stone-950">{item.title}</h1><ShareListingButton title={item.title} description={item.description?.replace(/\\s+/g, " ").trim().slice(0, 140)} /></div><p className="mt-2 flex items-center gap-1 text-sm text-stone-600"><MapPin className="size-4" />{item.neighbourhood} · {item.campus} · {item.spaces ?? 1} space(s)</p><p className="mt-5 font-display text-3xl font-bold text-brand-900">{formatNaira(Number(item.rent_amount))}<span className="ml-1 font-sans text-sm font-medium text-stone-500">/{period}</span></p><div className="mt-5 space-y-2 border-t border-stone-100 pt-4 text-sm text-stone-600"><p className="flex items-center gap-2"><CalendarDays className="size-4" /> Available: {item.available_from ?? "Contact advertiser"}</p><p>Listing expires: {new Date(item.expires_at).toLocaleDateString("en-NG")}</p></div></div>
          <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4"><p className="flex items-center gap-2 font-bold text-brand-900"><ShieldCheck className="size-5" /> Stay safe</p><p className="mt-2 text-sm leading-6 text-brand-900">Visit and inspect the property before paying. Confirm the owner or agent, agree on the terms in person, and do not transfer money to an unverified contact. ABSU Trade does not hold rent in escrow.</p></div>
          {phone ? <a href={`tel:+${phone}`} className="flex h-12 items-center justify-center gap-2 rounded-full border border-stone-200 bg-white font-bold text-stone-800"><Phone className="size-4" /> Call advertiser</a> : null}
          {whatsapp ? <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-full bg-brand-700 font-bold text-white hover:bg-brand-800"><CheckCircle2 className="size-4" /> WhatsApp advertiser</a> : null}
        </div>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 p-3 backdrop-blur lg:hidden"><div className="mx-auto flex max-w-md gap-2">{phone ? <a href={`tel:+${phone}`} className="flex h-12 flex-1 items-center justify-center rounded-full border border-stone-200 font-bold">Call</a> : null}{whatsapp ? <a href={`https://wa.me/${whatsapp}`} className="flex h-12 flex-1 items-center justify-center rounded-full bg-brand-700 font-bold text-white">WhatsApp</a> : null}</div></div>
    </div>
  );
}
