import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/utils";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_public_hux_agent_profile", { p_user_id: id });
  const profile = Array.isArray(data) ? data[0] : data;
  return { title: profile ? profile.full_name + " · Verified Hux Agent" : "Hux Agent", robots: { index: true, follow: true } };
}

export default async function PublicHuxAgentPage({ params }: { params: Params }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_public_hux_agent_profile", { p_user_id: id });
  const agent = Array.isArray(data) ? data[0] : data;
  if (!agent) notFound();
  const { data: properties } = await supabase.from("accommodation_listings")
    .select("id,title,neighbourhood,campus,listing_type,rent_amount,payment_period,image_paths,availability_status")
    .eq("owner_id", id).eq("status", "approved").gt("expires_at", new Date().toISOString())
    .or("availability_status.is.null,availability_status.in.(available,limited,pending_inspection)")
    .order("created_at", { ascending: false });

  const rawPhone = String(agent.phone ?? "").replace(/\\D/g, "");
  const phone = rawPhone.startsWith("0") ? "234" + rawPhone.slice(1) : rawPhone;
  const rawWhatsApp = String(agent.whatsapp ?? "").replace(/\\D/g, "");
  const whatsapp = rawWhatsApp.startsWith("0") ? "234" + rawWhatsApp.slice(1) : rawWhatsApp;

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      <section className="rounded-3xl border border-emerald-200 bg-white p-6 sm:p-9">
        <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-700"><BadgeCheck className="size-4" /> Verified Hux Agent</p>
        <h1 className="mt-3 text-3xl font-bold text-stone-950">{agent.full_name}</h1>
        {agent.agency_name ? <p className="mt-1 text-lg text-stone-600">{agent.agency_name}</p> : null}
        {agent.bio ? <p className="mt-4 max-w-3xl text-sm leading-7 text-stone-700">{agent.bio}</p> : null}
        {agent.location ? <p className="mt-4 flex items-center gap-2 text-sm text-stone-600"><MapPin className="size-4" />{agent.location}</p> : null}
        {agent.service_areas?.length ? <p className="mt-2 text-sm text-stone-500">Areas covered: {agent.service_areas.join(", ")}</p> : null}
        <div className="mt-5 flex flex-wrap gap-2">
          {agent.phone ? <a href={"tel:+" + phone} className="inline-flex h-11 items-center gap-2 rounded-xl border border-stone-200 px-4 text-sm font-semibold"><Phone className="size-4" /> Call</a> : null}
          {agent.whatsapp ? <a href={"https://wa.me/" + whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white"><MessageCircle className="size-4" /> WhatsApp</a> : null}
          {agent.email ? <a href={"mailto:" + agent.email} className="inline-flex h-11 items-center gap-2 rounded-xl border border-stone-200 px-4 text-sm font-semibold"><Mail className="size-4" /> Email</a> : null}
        </div>
      </section>
      <section className="space-y-4">
        <div><h2 className="text-2xl font-bold text-stone-950">Active accommodation listings</h2><p className="mt-1 text-sm text-stone-600">Listings managed by this verified agent.</p></div>
        {properties?.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{properties.map((item) => <Link key={item.id} href={"/lodges/" + item.id} className="rounded-2xl border border-stone-200 bg-white p-4 hover:border-brand-300"><p className="font-bold text-stone-950">{item.title}</p><p className="mt-1 text-xs text-stone-500">{item.neighbourhood} · {item.campus}</p><p className="mt-3 font-display text-xl font-bold text-brand-900">{formatNaira(Number(item.rent_amount))}<span className="ml-1 text-xs font-medium text-stone-500">/{item.payment_period}</span></p></Link>)}</div> : <p className="rounded-2xl border border-dashed border-stone-300 p-8 text-sm text-stone-600">No active properties listed right now.</p>}
      </section>
    </div>
  );
}
