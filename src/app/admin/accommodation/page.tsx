import type { Metadata } from "next";
import Link from "next/link";
import { moderateAccommodationListing } from "@/app/admin/actions";
import { Card, PageHeader } from "@/components/ui/card";
import { EmptyState, StatusBadge } from "@/components/ui/feedback";
import { SubmitButton } from "@/components/ui/submit-button";
import { createClient } from "@/lib/supabase/server";
export const metadata:Metadata={title:"Accommodation moderation"};
export default async function AdminAccommodationPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const params=await searchParams;const status=String(params.status??"pending");
 const allowed=["pending","approved","rejected","occupied","archived"];
 const selected=allowed.includes(status)?status:"pending";
 const supabase=await createClient();
 const {data,error}=await supabase.from("accommodation_listings").select("id,title,description,campus,neighbourhood,listing_type,rent_amount,payment_period,advertiser_type,contact_phone,status,created_at,owner_id").eq("status",selected).order("created_at",{ascending:false}).limit(80);
 if(error)console.error("[admin] accommodation queue failed:",error.message);
 const campusNames:Record<string,string>={uturu:"Uturu",aba:"Aba",umuahia:"Umuahia"};
 return <><PageHeader title="Accommodation moderation" description="Review accommodation listings separately from product listings." actions={<Link href="/admin/accommodation/reports" className="text-sm font-semibold text-brand-800 underline">View reports</Link>}/><nav className="mb-5 flex flex-wrap gap-2">{allowed.map(s=><Link key={s} href={"/admin/accommodation?status="+s} className={"rounded-full px-3 py-1.5 text-sm font-medium capitalize "+(s===selected?"bg-brand-800 text-white":"bg-white text-stone-700 ring-1 ring-stone-200")}>{s}</Link>)}</nav>{(data??[]).length===0?<EmptyState title={"No "+selected+" accommodation listings"}/>:<div className="space-y-4">{(data??[]).map(item=><Card key={item.id} className="space-y-3"><div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-semibold">{item.title}</h2><p className="text-xs text-stone-500">{campusNames[item.campus]} · {item.neighbourhood} · {item.advertiser_type} · {new Date(item.created_at).toLocaleDateString("en-NG")}</p></div><StatusBadge status={item.status}/></div><p className="text-sm text-stone-700">{item.description}</p><p className="text-sm font-semibold">₦{Number(item.rent_amount).toLocaleString("en-NG")} · {item.listing_type.replace(/_/g," ")} · {item.payment_period}</p><p className="text-xs text-stone-500">Advertiser contact: {item.contact_phone} · Account: {item.owner_id}</p><form action={moderateAccommodationListing} className="space-y-2 border-t border-stone-100 pt-3"><input type="hidden" name="listing_id" value={item.id}/><input name="note" maxLength={300} placeholder="Moderator note (optional)" className="h-10 w-full rounded-xl border border-stone-300 px-3 text-sm"/><div className="flex flex-wrap gap-2">{item.status!=="approved"?<SubmitButton name="status" value="approved" size="sm">Approve</SubmitButton>:null}{item.status!=="rejected"?<SubmitButton name="status" value="rejected" size="sm" variant="danger">Reject</SubmitButton>:null}{item.status==="approved"?<SubmitButton name="status" value="occupied" size="sm" variant="outline">Mark occupied</SubmitButton>:null}{item.status!=="archived"?<SubmitButton name="status" value="archived" size="sm" variant="outline">Archive</SubmitButton>:null}</div></form></Card>)}</div>}</>;
}
