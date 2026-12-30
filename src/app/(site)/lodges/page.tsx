import type { Metadata } from "next";
import Link from "next/link";
import { Building2, MapPin, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getRoles, getUser } from "@/lib/auth";
import { formatNaira } from "@/lib/utils";

export const metadata: Metadata = { title: "Lodges and accommodation", description: "Find rooms, bed spaces and lodges around ABSU Uturu." };

type Filters = { campus?: string; type?: string; period?: string; budget?: string };
const typeLabels: Record<string, string> = { full_lodge: "Full lodge", single_room: "Single room", bed_space: "Bed space", roommate_request: "Roommate request" };
const periodLabels: Record<string, string> = { monthly: "per month", semester: "per semester", yearly: "per year", one_time: "one-time" };

export default async function LodgesPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const filters = await searchParams;
  const [user, supabase] = await Promise.all([getUser(), createClient()]);
  const roles = user ? await getRoles(user.id) : [];
  let query = supabase.from("accommodation_listings")
    .select("id,title,description,campus,neighbourhood,listing_type,rent_amount,payment_period,facilities,available_from,expires_at,image_paths,created_at,availability_status,last_confirmed_at")
    .eq("status", "approved").gt("expires_at", new Date().toISOString()).or("availability_status.is.null,availability_status.in.(available,limited,pending_inspection)").order("created_at", { ascending: false });
  if (filters.campus) query = query.eq("campus", filters.campus);
  if (filters.type) query = query.eq("listing_type", filters.type);
  if (filters.period) query = query.eq("payment_period", filters.period);
  if (filters.budget && Number.isFinite(Number(filters.budget))) query = query.lte("rent_amount", Number(filters.budget));
  const { data, error } = await query;
  if (error) console.error("[lodges] list failed:", error.message);
  const listings = await Promise.all((data ?? []).map(async (item) => {
    const imagePath = Array.isArray(item.image_paths) ? item.image_paths[0] : null;
    if (!imagePath) return { ...item, coverUrl: null };
    const { data: signed } = await supabase.storage.from("accommodation-images").createSignedUrl(imagePath, 60 * 60);
    return { ...item, coverUrl: signed?.signedUrl ?? null };
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">Live around ABSU</p><h1 className="mt-2 text-3xl font-bold text-stone-950 sm:text-4xl">Find a place to stay</h1><p className="mt-2 text-sm text-stone-600">Browse available rooms, bed spaces and lodges around campus.</p></div>
        {roles.includes("hux_agent") ? <Link href="/hux/dashboard" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-700 px-5 text-sm font-bold text-white hover:bg-brand-800"><Plus className="size-4" /> Hux Agent dashboard</Link> : <Link href="/hux" className="inline-flex h-11 items-center gap-2 rounded-full border border-brand-300 bg-white/70 px-5 text-sm font-bold text-brand-500 transition hover:bg-brand-500/10">Become a Hux Agent</Link>}
      </div>
      <form className="glass-panel grid grid-cols-2 gap-2 p-3 sm:grid-cols-4">
        <select name="campus" defaultValue={filters.campus ?? ""} className="min-h-12 rounded-xl border border-stone-200 bg-stone-100 px-3 text-sm text-stone-950"><option value="">All campuses</option><option value="uturu">ABSU Uturu</option><option value="aba">Aba</option><option value="umuahia">Umuahia</option></select>
        <select name="type" defaultValue={filters.type ?? ""} className="min-h-11 rounded-xl border border-stone-200 bg-white px-3 text-sm"><option value="">Any type</option><option value="single_room">Single room</option><option value="bed_space">Bed space</option><option value="full_lodge">Full lodge</option></select>
        <select name="period" defaultValue={filters.period ?? ""} className="min-h-11 rounded-xl border border-stone-200 bg-white px-3 text-sm"><option value="">Any period</option><option value="monthly">Monthly</option><option value="semester">Semester</option><option value="yearly">Yearly</option><option value="one_time">One-time</option></select>
        <div className="flex gap-2"><input name="budget" type="number" min="0" defaultValue={filters.budget ?? ""} placeholder="Max budget ₦" className="min-w-0 w-full rounded-xl border border-stone-200 bg-stone-100 px-3 text-sm text-stone-950 placeholder:text-stone-500" /><button className="cyber-button rounded-xl px-3 text-sm font-bold">Filter</button></div>
      </form>
      {listings.length ? <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {listings.map((item) => <Link key={item.id} href={`/lodges/${item.id}`} className="group overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-gold-400 hover:shadow-lg">
          <div role="img" aria-label={item.title} className="grid aspect-[16/10] place-items-center bg-gradient-to-br from-brand-100 to-brand-50 text-brand-700" style={item.coverUrl ? { backgroundImage: `url("${item.coverUrl}")`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>{item.coverUrl ? null : <Building2 className="size-12 opacity-60" />}</div>
          <div className="space-y-3 p-4"><div className="flex flex-wrap gap-2"><span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800">{typeLabels[item.listing_type] ?? item.listing_type}</span><span className="rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-600">{item.campus}</span><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">{item.availability_status === "limited" ? "Limited availability" : item.availability_status === "pending_inspection" ? "Viewing pending" : "Available"}</span></div>
            <h2 className="line-clamp-2 text-lg font-bold text-stone-950">{item.title}</h2><p className="flex items-center gap-1 text-sm text-stone-500"><MapPin className="size-4" />{item.neighbourhood}</p>
            <p className="font-display text-2xl font-bold text-brand-900">{formatNaira(Number(item.rent_amount))}<span className="ml-1 font-sans text-xs font-medium text-stone-500">{periodLabels[item.payment_period] ?? item.payment_period}</span></p>
            <p className="line-clamp-2 text-sm leading-6 text-stone-600">{item.description}</p>{item.last_confirmed_at ? <p className="text-[11px] text-stone-400">Availability confirmed {new Date(item.last_confirmed_at).toLocaleDateString("en-NG")}</p> : null}
          </div>
        </Link>)}
      </div> : <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center"><Building2 className="mx-auto size-10 text-stone-400" /><h2 className="mt-3 font-bold text-stone-900">No approved accommodation yet</h2><p className="mt-1 text-sm text-stone-600">Try another filter or check back soon.</p></div>}
    </div>
  );
}
