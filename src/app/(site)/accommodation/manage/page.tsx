import Link from "next/link";
import { PageHeader, Card } from "@/components/ui/card";
import { StatusBadge, EmptyState } from "@/components/ui/feedback";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { markAccommodationOccupied, renewAccommodationListing } from "@/app/(site)/accommodation/actions";
import { formatNaira } from "@/lib/utils";
export const metadata={title:"My accommodation listings"};
export default async function ManageAccommodationPage(){
 const supabase=await createClient();
 const user=await requireUser("/accommodation/manage");
 const {data,error}=await supabase.from("accommodation_listings").select("id,title,campus,neighbourhood,listing_type,rent_amount,payment_period,status,created_at,expires_at").eq("owner_id",user.id).order("created_at",{ascending:false});
 if(error)console.error("[accommodation] owner listings failed:",error.message);
 const soon=new Date().getTime()+7*24*60*60*1000;
 const campuses:Record<string,string>={uturu:"Uturu",aba:"Aba",umuahia:"Umuahia"};
 return <div className="space-y-5"><PageHeader title="My accommodation listings" description="Track review status and update availability." actions={<Link href="/accommodation/new" className="rounded-full bg-brand-900 px-4 py-2.5 text-sm font-semibold text-white">Post a listing</Link>}/>
 {(data??[]).length===0?<EmptyState title="You have not posted accommodation yet" description="Your accommodation listings will appear here."/>:<div className="space-y-3">{data!.map(item=><Card key={item.id} className="space-y-3"><div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-semibold">{item.title}</h2><p className="text-xs text-stone-500">{campuses[item.campus]} · {item.neighbourhood} · {item.listing_type.replace(/_/g," ")}</p></div><StatusBadge status={item.status}/></div><p className="font-semibold">{formatNaira(Number(item.rent_amount))} <span className="text-xs font-normal text-stone-500">/ {item.payment_period}</span></p><p className="text-xs text-stone-500">Expires {new Date(item.expires_at).toLocaleDateString("en-NG")}</p><div className="flex flex-wrap gap-3"><Link href={"/accommodation/"+item.id} className="text-sm font-semibold text-brand-800 underline">View listing</Link>{item.status==="approved"&&new Date(item.expires_at).getTime()<soon?<form action={renewAccommodationListing}><input type="hidden" name="listing_id" value={item.id}/><button className="text-sm font-semibold text-brand-800 underline">Renew for 45 days</button></form>:null}{item.status==="approved"?<form action={markAccommodationOccupied}><input type="hidden" name="listing_id" value={item.id}/><button className="text-sm font-semibold text-amber-800 underline">Mark occupied</button></form>:null}</div></Card>)}</div>}</div>;
}