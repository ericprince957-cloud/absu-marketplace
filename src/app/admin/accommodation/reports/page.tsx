import Link from "next/link";
import { PageHeader, Card } from "@/components/ui/card";
import { EmptyState, StatusBadge } from "@/components/ui/feedback";
import { SubmitButton } from "@/components/ui/submit-button";
import { createClient } from "@/lib/supabase/server";
import { updateAccommodationReport } from "@/app/admin/actions";
export const metadata={title:"Accommodation reports"};
export default async function AccommodationReportsPage(){
 const supabase=await createClient();
 const {data,error}=await supabase.from("accommodation_reports").select("id,listing_id,reporter_id,reason,details,status,created_at,admin_note,accommodation_listings(title,campus,neighbourhood)").order("created_at",{ascending:false}).limit(100);
 if(error)console.error("[admin] accommodation reports failed:",error.message);
 return <div className="space-y-5"><PageHeader title="Accommodation reports" description="Review reports submitted against accommodation listings." actions={<Link href="/admin/accommodation" className="text-sm font-semibold text-brand-800 underline">Back to moderation</Link>}/>
 {(data??[]).length===0?<EmptyState title="No accommodation reports"/>:<div className="space-y-4">{data!.map(report=><Card key={report.id} className="space-y-3"><div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-semibold">{(report.accommodation_listings as {title?:string}|null)?.title??"Accommodation listing"}</h2><p className="text-xs text-stone-500">{report.reason.replace(/_/g," ")} · {new Date(report.created_at).toLocaleString("en-NG")}</p></div><StatusBadge status={report.status}/></div><p className="text-sm text-stone-700">{report.details}</p><p className="text-xs text-stone-500">Listing ID: {report.listing_id} · Reporter: {report.reporter_id}</p><form action={updateAccommodationReport} className="space-y-2 border-t border-stone-100 pt-3"><input type="hidden" name="report_id" value={report.id}/><input name="admin_note" defaultValue={report.admin_note??""} maxLength={500} placeholder="Internal admin note" className="h-10 w-full rounded-xl border border-stone-300 px-3 text-sm"/><div className="flex flex-wrap gap-2"><SubmitButton name="status" value="reviewing" size="sm" variant="outline">Reviewing</SubmitButton><SubmitButton name="status" value="resolved" size="sm">Resolve</SubmitButton><SubmitButton name="status" value="dismissed" size="sm" variant="danger">Dismiss</SubmitButton></div></form></Card>)}</div>}</div>;
}