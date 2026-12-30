import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, CheckCircle2, Mail, MapPin, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/utils";
import { ShareListingButton } from "@/components/product/share-listing-button";
import { PropertyEnquiryForm } from "@/components/hux/property-enquiry-form";
import { PropertyViewTracker } from "@/components/hux/property-view-tracker";
import { SaveAccommodationButton } from "@/components/hux/save-accommodation-button";
import { PropertyViewingForm } from "@/components/hux/property-viewing-form";
import { getUser } from "@/lib/auth";

type Params = Promise<{ id: string }>;

const safeListingFields = "id,owner_id,advertiser_type,title,description,campus,neighbourhood,listing_type,rent_amount,payment_period,facilities,status,available_from,expires_at,image_paths,spaces,availability_status,last_confirmed_at";

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("accommodation_listings").select("title,neighbourhood").eq("id", id).maybeSingle();
  const description = data ? "View " + data.title + " in " + data.neighbourhood + " on ABSU Trade. Find accommodation around ABSU Uturu." : "Find accommodation around ABSU Uturu on ABSU Trade.";
  return {
    title: data ? data.title + " · " + data.neighbourhood : "Accommodation",
    description,
    alternates: { canonical: "/lodges/" + id },
    openGraph: { title: data ? data.title + " · ABSU Trade" : "Accommodation · ABSU Trade", description, url: "/lodges/" + id, type: "website" },
  };
}

export default async function LodgeDetailPage({ params }: { params: Params }) {
  const { id } = await params;
  const [supabase, user] = await Promise.all([createClient(), getUser()]);
  const { data: item, error } = await supabase.from("accommodation_listings").select(safeListingFields).eq("id", id).maybeSingle();
  if (error || !item || item.status !== "approved") notFound();
  // eslint-disable-next-line react-hooks/purity
  if (new Date(item.expires_at).getTime() <= Date.now()) notFound();
  if (["rented", "sold", "unconfirmed"].includes(String(item.availability_status ?? ""))) notFound();

  const { data: savedRow } = user ? await supabase.from("saved_accommodation_listings").select("listing_id").eq("user_id", user.id).eq("listing_id", item.id).maybeSingle() : { data: null };
  const { data: agentRows } = await supabase.rpc("get_public_hux_agent_profile", { p_user_id: item.owner_id });
  const agent = Array.isArray(agentRows) ? agentRows[0] : agentRows;
  const rawPhone = String(agent?.phone ?? "").replace(/\D/g, "");
  const phone = rawPhone.startsWith("0") ? "234" + rawPhone.slice(1) : rawPhone;
  const whatsappRaw = String(agent?.whatsapp ?? "").replace(/\D/g, "");
  const whatsapp = whatsappRaw.startsWith("0") ? "234" + whatsappRaw.slice(1) : whatsappRaw;
  const period = item.payment_period === "yearly" ? "year" : item.payment_period === "semester" ? "semester" : item.payment_period === "monthly" ? "month" : "one-time";
  const facilities = Array.isArray(item.facilities) ? item.facilities : [];
  const imagePath = Array.isArray(item.image_paths) ? item.image_paths[0] : null;
  const { data: signedImage } = imagePath ? await supabase.storage.from("accommodation-images").createSignedUrl(imagePath, 60 * 60) : { data: null };
  const serviceAreas = Array.isArray(agent?.service_areas) ? agent.service_areas : [];

  return (
    <div className="space-y-6 pb-24">
      <PropertyViewTracker listingId={item.id} />
      <Link href="/lodges" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700"><ArrowLeft className="size-4" /> All accommodation</Link>
      <div className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
        <div className="space-y-5">
          <div role="img" aria-label={item.title} className="grid aspect-[16/10] place-items-center rounded-2xl bg-gradient-to-br from-brand-100 to-brand-50 text-brand-700" style={signedImage?.signedUrl ? { backgroundImage: "url(\"" + signedImage.signedUrl + "\")", backgroundSize: "cover", backgroundPosition: "center" } : undefined}>
            {signedImage?.signedUrl ? null : <span className="text-center"><span className="mx-auto grid size-16 place-items-center rounded-2xl bg-white/70"><MapPin className="size-8" /></span><span className="mt-3 block text-sm font-semibold">Accommodation in {item.neighbourhood}</span></span>}
          </div>
          <section className="rounded-2xl border border-stone-200 bg-white p-5"><h2 className="text-lg font-bold">Description</h2><p className="mt-3 whitespace-pre-line text-sm leading-7 text-stone-700">{item.description}</p></section>
          <section className="rounded-2xl border border-stone-200 bg-white p-5"><h2 className="font-bold">Facilities</h2><div className="mt-3 flex flex-wrap gap-2">{facilities.length ? facilities.map((f: string) => <span key={f} className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800">{f}</span>) : <p className="text-sm text-stone-500">Facility details have not been provided.</p>}</div></section>
        </div>
        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-800">{item.listing_type.replaceAll("_", " ")}</span>
            <div className="mt-3 flex flex-wrap items-start justify-between gap-3"><h1 className="text-2xl font-bold text-stone-950">{item.title}</h1><div className="flex flex-wrap items-center gap-2"><SaveAccommodationButton listingId={item.id} initialSaved={Boolean(savedRow)} loggedIn={Boolean(user)} /><ShareListingButton title={item.title} description={item.description?.replace(/\s+/g, " ").trim().slice(0, 140)} /></div></div>
            <p className="mt-2 flex items-center gap-1 text-sm text-stone-600"><MapPin className="size-4" />{item.neighbourhood} · {item.campus} · {item.spaces ?? 1} space(s)</p>
            <p className="mt-5 font-display text-3xl font-bold text-brand-900">{formatNaira(Number(item.rent_amount))}<span className="ml-1 font-sans text-sm font-medium text-stone-500">/{period}</span></p>
            <div className="mt-5 space-y-2 border-t border-stone-100 pt-4 text-sm text-stone-600">
              <p className="flex items-center gap-2"><CalendarDays className="size-4" /> Available: {item.available_from ?? "Confirm with agent"}</p>
              <p>Availability: {item.availability_status === "limited" ? "Limited availability" : item.availability_status === "pending_inspection" ? "Pending inspection" : item.availability_status === "available" ? "Available" : "Awaiting latest confirmation"}</p>
              {item.last_confirmed_at ? <p>Last confirmed: {new Date(item.last_confirmed_at).toLocaleDateString("en-NG")}</p> : null}
            </div>
          </div>

          {agent ? (
            <section className="rounded-2xl border border-emerald-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div><p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Verified Hux Agent</p><h2 className="mt-1 text-lg font-bold text-stone-950"><Link href={"/hux/agents/" + agent.user_id} className="hover:underline">{agent.full_name}</Link></h2>{agent.agency_name ? <p className="text-sm text-stone-600">{agent.agency_name}</p> : null}</div>
                <CheckCircle2 className="size-6 shrink-0 text-emerald-600" />
              </div>
              {agent.bio ? <p className="mt-3 text-sm leading-6 text-stone-600">{agent.bio}</p> : null}
              {agent.location ? <p className="mt-2 text-sm text-stone-600">{agent.location}</p> : null}
              {serviceAreas.length ? <p className="mt-2 text-xs text-stone-500">Areas covered: {serviceAreas.join(", ")}</p> : null}
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {phone ? <a href={"tel:+" + phone} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-stone-200 px-3 text-sm font-semibold"><Phone className="size-4" /> Call agent</a> : null}
                {whatsapp ? <a href={"https://wa.me/" + whatsapp} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 text-sm font-semibold text-white"><MessageCircle className="size-4" /> WhatsApp</a> : null}
                {agent.email ? <a href={"mailto:" + agent.email} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-stone-200 px-3 text-sm font-semibold"><Mail className="size-4" /> Email agent</a> : null}
              </div>
              {!phone && !whatsapp && !agent.email ? <p className="mt-3 text-sm text-stone-600">This agent prefers to keep direct contact private. Send an enquiry or request a viewing using the ABSU Trade forms below.</p> : null}
            </section>
          ) : (
            <section className="rounded-2xl border border-stone-200 bg-stone-50 p-5">
              <p className="flex items-center gap-2 font-bold text-stone-900"><ShieldCheck className="size-5 text-brand-700" /> Agent contact protected</p>
              <p className="mt-2 text-sm leading-6 text-stone-600">Public contact details are shown only when a verified, subscribed Hux Agent chooses to display them. You can still send a private enquiry through ABSU Trade when the agent profile is active.</p>
            </section>
          )}
          {agent && user ? <div className="space-y-3"><PropertyEnquiryForm listingId={item.id} /><PropertyViewingForm listingId={item.id} /></div> : agent && !user ? <p className="rounded-xl bg-brand-50 p-3 text-sm text-brand-900"><Link href="/login" className="font-bold underline">Log in</Link> to send an enquiry or request a viewing.</p> : null}

          <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4"><p className="flex items-center gap-2 font-bold text-brand-900"><ShieldCheck className="size-5" /> Stay safe</p><p className="mt-2 text-sm leading-6 text-brand-900">Visit and inspect the property before paying. Confirm the agent and agree on the terms in person. ABSU Trade does not hold rent in escrow.</p></div>
        </div>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 p-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-md gap-2">
          {phone ? <a href={"tel:+" + phone} className="flex h-12 flex-1 items-center justify-center rounded-full border border-stone-200 font-bold">Call</a> : null}
          {whatsapp ? <a href={"https://wa.me/" + whatsapp} className="flex h-12 flex-1 items-center justify-center rounded-full bg-emerald-600 font-bold text-white">WhatsApp</a> : null}
          {agent?.email ? <a href={"mailto:" + agent.email} className="flex h-12 flex-1 items-center justify-center rounded-full border border-stone-200 font-bold">Email</a> : null}
        </div>
      </div>
    </div>
  );
}
