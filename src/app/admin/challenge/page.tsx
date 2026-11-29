import { PageHeader, Card } from "@/components/ui/card";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { SubmitButton } from "@/components/ui/submit-button";
import { createClient } from "@/lib/supabase/server";
import { reviewChallengeSubmission } from "@/app/challenge/actions";
export const metadata={title:"Campus Challenge"};
export default async function AdminChallengePage(){
 const db=await createClient();
 const {data:event}=await db.from("campus_challenges").select("id,title,status,starts_at,ends_at").eq("slug","campus-challenge-2026").single();
 if(!event) return <EmptyState title="Challenge not configured"/>;
 const [{data:queue},{count:participantCount},{data:activities},{data:scores}]=await Promise.all([
  db.from("campus_challenge_submissions").select("id,proof_url,note,status,created_at,profiles(full_name,email),campus_challenge_activities(title,points)").eq("challenge_id",event.id).eq("status","pending").order("created_at"),
  db.from("campus_challenge_participants").select("id",{count:"exact",head:true}).eq("challenge_id",event.id),
  db.from("campus_challenge_activities").select("id,title,points,max_per_user,is_active").eq("challenge_id",event.id).order("points",{ascending:false}),
  db.from("campus_challenge_submissions").select("user_id,awarded_points,profiles(full_name,email)").eq("challenge_id",event.id).eq("status","approved")
 ]);
 const totals=new Map<string,{name:string;email:string;points:number}>();
 for(const row of scores??[]){const p=Array.isArray(row.profiles)?row.profiles[0]:row.profiles;const old=totals.get(row.user_id)??{name:p?.full_name??"Participant",email:p?.email??"",points:0};old.points+=row.awarded_points;totals.set(row.user_id,old);}
 const ranking=[...totals.entries()].sort((a,b)=>b[1].points-a[1].points);
 return <div className="space-y-6"><PageHeader title="Campus Challenge control" description="Review proof, approve points and monitor the live competition."/>
 <div className="grid grid-cols-2 gap-3 sm:grid-cols-4"><Card className="p-4"><p className="text-xs text-stone-500">Status</p><p className="font-bold capitalize">{event.status}</p></Card><Card className="p-4"><p className="text-xs text-stone-500">Participants</p><p className="text-2xl font-bold">{participantCount??0}</p></Card><Card className="p-4"><p className="text-xs text-stone-500">Pending proofs</p><p className="text-2xl font-bold">{queue?.length??0}</p></Card><Card className="p-4"><p className="text-xs text-stone-500">Activities</p><p className="text-2xl font-bold">{activities?.length??0}</p></Card></div>
 <section><h2 className="mb-3 text-lg font-bold">Proof awaiting review</h2>{!queue?.length?<EmptyState title="No pending submissions"/>:<div className="space-y-3">{queue.map((s:any)=>{const p=Array.isArray(s.profiles)?s.profiles[0]:s.profiles;const a=Array.isArray(s.campus_challenge_activities)?s.campus_challenge_activities[0]:s.campus_challenge_activities;return <Card key={s.id} className="space-y-3 p-4"><div><p className="font-semibold">{p?.full_name??"Participant"} · {a?.title} ({a?.points} pts)</p><p className="text-xs text-stone-500">{p?.email} · {new Date(s.created_at).toLocaleString("en-NG")}</p></div>{s.note?<p className="text-sm">{s.note}</p>:null}<a className="break-all text-sm text-brand-700 underline" href={s.proof_url} target="_blank" rel="noreferrer">Open proof</a><form action={reviewChallengeSubmission} className="space-y-2"><input type="hidden" name="submission_id" value={s.id}/><input name="admin_note" maxLength={500} placeholder="Optional review note" className="h-10 w-full rounded-xl border px-3 text-sm"/><div className="flex gap-2"><SubmitButton name="decision" value="approve" size="sm">Approve points</SubmitButton><SubmitButton name="decision" value="reject" variant="danger" size="sm">Reject</SubmitButton></div></form></Card>})}</div>}</section>
 <section><h2 className="mb-3 text-lg font-bold">Activity rules</h2><div className="space-y-2">{(activities??[]).map((a:any)=><Card key={a.id} className="flex items-center justify-between gap-3 p-3"><div><p className="font-medium">{a.title}</p><p className="text-xs text-stone-500">Limit {a.max_per_user} · {a.is_active?"Active":"Paused"}</p></div><Badge tone="green">{a.points} points</Badge></Card>)}</div></section>
 <section><h2 className="mb-3 text-lg font-bold">Current leaderboard</h2>{ranking.length?<ol className="space-y-2">{ranking.map(([id,p],i)=><li key={id} className="flex justify-between rounded-xl border bg-white p-3"><span>{i+1}. {p.name} <span className="text-xs text-stone-500">{p.email}</span></span><strong>{p.points} pts</strong></li>)}</ol>:<EmptyState title="No verified points yet"/>}</section></div>;
}
