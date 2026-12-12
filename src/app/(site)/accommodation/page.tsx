import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Home, Users, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatNaira } from "@/lib/utils";

export const metadata: Metadata = { title: "Student accommodation", description: "Find rooms, bed spaces and lodges around ABSU campuses." };
const campuses = ["uturu", "aba", "umuahia"] as const;
const kinds = ["full_lodge", "single_room", "bed_space", "roommate_request"] as const;
const campusName: Record<string,string> = { uturu:"Uturu", aba:"Aba", umuahia:"Umuahia" };
const kindName: Record<string,string> = { full_lodge:"Full lodge / apartment", single_room:"Single room", bed_space:"Bed space", roommate_request:"Roommate request" };

export default async function AccommodationPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
 const p=await searchParams; const campus=String(p.campus??""); const kind=String(p.type??""); const max=Number(p.max??0); const period=String(p.period??""); const area=String(p.area??"").trim().replace(/[,()%]/g,"").slice(0,80);
 const supabase=await createClient();
 let query=supabase.from("accommodation_listings").select("id,title,description,campus,neighbourhood,listing_type,rent_amount,payment_period,facilities,image_paths,created_at").eq("status","approved").gt("expires_at",new Date().toISOString()).order("created_at",{ascending:false}).limit(60);
 if(campuses.includes(campus as typeof campuses[number])) query=query.eq("campus",campus);
 if(kinds.includes(kind as typeof kinds[number])) query=query.eq("listing_type",kind);
 if(max>0 && Number.isFinite(max)) query=query.lte("rent_amount",max);
 if(["monthly","semester","yearly","one_time"].includes(period)) query=query.eq("payment_period",period);
 if(area) query=query.ilike("neighbourhood","%"+area+"%");
 const {data,error}=await query; if(error) console.error("[accommodation] listings failed:",error.message);
 const paths=(data??[]).flatMap(item=>item.image_paths??[]);let imageByPath=new Map<string,string>();if(paths.length){const admin=createAdminClient();const {data:signed}=await admin.storage.from("accommodation-images").createSignedUrls(paths,3600);for(const item of signed??[]){if(item.path&&item.signedUrl)imageByPath.set(item.path,item.signedUrl);}}
 return <div className="space-y-6">
  <PageHeader title="Student accommodation" description="Find rooms, bed spaces and lodges around ABSU campuses." actions={<div className="flex flex-wrap gap-2"><Link href="/accommodation/manage" className="inline-flex h-11 items-center rounded-xl border border-stone-300 px-3 text-sm font-semibold text-stone-700">My listings</Link><Link href="/accommodation/new" className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-900 px-4 text-sm font-semibold text-white">Post accommodation <ArrowRight className="size-4"/></Link></div>}/>
  <section className="rounded-2xl border border-stone-200 bg-white p-4">
   <form method="get" className="grid gap-3 sm:grid-cols-3">
    <label className="text-xs font-semibold text-stone-600">Campus<select name="campus" defaultValue={campus} className="mt-1 h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm"><option value="">All campuses</option>{campuses.map(c=><option key={c} value={c}>{campusName[c]}</option>)}</select></label>
    <label className="text-xs font-semibold text-stone-600">Accommodation type<select name="type" defaultValue={kind} className="mt-1 h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm"><option value="">All types</option>{kinds.map(k=><option key={k} value={k}>{kindName[k]}</option>)}</select></label>
    <label className="text-xs font-semibold text-stone-600">Maximum budget (₦)<input name="max" type="number" min="0" defaultValue={p.max?String(p.max):""} placeholder="Any budget" className="mt-1 h-11 w-full rounded-xl border border-stone-300 px-3 text-sm"/></label>
    <label className="text-xs font-semibold text-stone-600">Payment period<select name="period" defaultValue={period} className="mt-1 h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm"><option value="">Any period</option><option value="yearly">Yearly</option><option value="semester">Per semester</option><option value="monthly">Monthly</option><option value="one_time">One-time</option></select></label>
    <label className="text-xs font-semibold text-stone-600">Neighbourhood<input name="area" defaultValue={area} placeholder="Search area" className="mt-1 h-11 w-full rounded-xl border border-stone-300 px-3 text-sm"/></label>
    <button className="h-11 rounded-xl bg-brand-800 px-4 text-sm font-semibold text-white sm:col-span-3">Apply filters</button>
   </form>
  </section>
  {(data??[]).length===0?<div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center"><Home className="mx-auto size-8 text-stone-400"/><h2 className="mt-3 font-semibold">No accommodation listings yet</h2><p className="mt-1 text-sm text-stone-500">Be among the first to post a room, lodge or bed space.</p><Link href="/accommodation/new" className="mt-4 inline-flex text-sm font-semibold text-brand-800 underline">Post a listing</Link></div>:<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{(data??[]).map(item=><article key={item.id} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-2"><span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800">{kindName[item.listing_type]}</span><span className="text-xs text-stone-500">{campusName[item.campus]}</span></div>{item.image_paths?.[0]&&imageByPath.get(item.image_paths[0])?<img src={imageByPath.get(item.image_paths[0])} alt="" className="mt-3 h-40 w-full rounded-xl object-cover"/>:null}<h2 className="mt-3 font-semibold text-stone-950">{item.title}</h2><p className="mt-1 flex items-center gap-1 text-xs text-stone-500"><MapPin className="size-3.5"/>{item.neighbourhood}</p><p className="mt-3 line-clamp-3 text-sm text-stone-600">{item.description}</p><p className="mt-4 text-lg font-bold text-brand-900">{formatNaira(Number(item.rent_amount))}<span className="ml-1 text-xs font-normal text-stone-500">/{item.payment_period==="yearly"?"year":item.payment_period==="semester"?"semester":item.payment_period==="monthly"?"month":"one-time"}</span></p><p className="mt-2 flex items-center gap-1 text-xs text-stone-500"><Users className="size-3.5"/> Contact advertiser for availability</p><Link href={"/accommodation/"+item.id} className="mt-4 inline-flex text-sm font-semibold text-brand-800 underline">View details</Link></article>)}</div>}
  <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">Safety: inspect the accommodation and confirm the advertiser has authority to rent it before making any payment. ABSU Trade does not collect rent or guarantee property ownership.</p>
 </div>;
}
