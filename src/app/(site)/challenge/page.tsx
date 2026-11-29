import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { joinCampusChallenge, submitChallengeProof } from "@/app/challenge/actions";
import { PageHeader, Card } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/submit-button";
import { Badge } from "@/components/ui/feedback";
export const metadata:Metadata={title:"ABSU Trade Campus Challenge",description:"Join the ABSU Trade Campus Challenge. Complete activities, submit proof and earn verified points."};
export default async function CampusChallengePage(){
 const user=await requireUser("/challenge");
 const db=await createClient();
 const {data:event}=await db.from("campus_challenges").select("*").eq("slug","campus-challenge-2026").single();
 if(!event)return <PageHeader title="Campus Challenge" description="The challenge is being prepared."/>;
 const [{data:activities},{data:joined},{data:submissions},{data:board}]=await Promise.all([
 db.from("campus_challenge_activities").select("*").eq("challenge_id",event.id).eq("is_active",true).order("points",{ascending:false}),
 db.from("campus_challenge_participants").select("id").eq("challenge_id",event.id).eq("user_id",user.id).maybeSingle(),
 db.from("campus_challenge_submissions").select("id,status,awarded_points,admin_note,created_at,campus_challenge_activities(title)").eq("challenge_id",event.id).eq("user_id",user.id).order("created_at",{ascending:false}),
 db.from("campus_challenge_submissions").select("user_id,awarded_points,profiles(full_name)").eq("challenge_id",event.id).eq("status","approved")
 ]);
 const points=(submissions??[]).reduce((n,s)=>n+s.awarded_points,0);
 const scores=new Map<string,{name:string;points:number}>();for(const r of board??[]){const p=Array.isArray(r.profiles)?r.profiles[0]:r.profiles;const old=scores.get(r.user_id)??{name:p?.full_name??"Participant",points:0};old.points+=r.awarded_points;scores.set(r.user_id,old);}
 const ranking=[...scores.entries()].sort((a,b)=>b[1].points-a[1].points).slice(0,10);
 const open=event.status==="open"&&Date.now()>=Date.parse(event.starts_at)&&Date.now()<=Date.parse(event.ends_at);
 return <div className="mx-auto max-w-4xl space-y-6"><Link href="/" className="text-sm font-semibold text-brand-700">← Back to ABSU Trade</Link><section className="rounded-3xl bg-brand-950 p-6 text-white sm:p-9"><p className="text-xs font-bold uppercase tracking-widest text-gold-300">First edition · 2026</p><h1 className="mt-3 text-3xl font-bold sm:text-4xl">ABSU Trade <span className="text-gold-400">Campus Challenge</span></h1><p className="mt-3 text-white/80">29 November – 3 December 2026 · Free entry · Top three earn recognition awards.</p><div className="mt-4 flex gap-3"><Badge tone="green">{event.status==="open"?(open?"Challenge live":"Registration open"):event.status}</Badge><Badge>{points} verified points</Badge></div></section>
 {!joined?<Card className="p-5"><h2 className="font-bold">Join the challenge</h2><p className="mt-1 text-sm text-stone-600">Free entry. You do not need seller membership.</p><form action={joinCampusChallenge} className="mt-3"><SubmitButton disabled={!open}>Join free</SubmitButton></form></Card>:<Card className="p-5"><p className="text-sm text-stone-500">Your verified score</p><p className="text-3xl font-bold">{points} points</p><p className="text-sm text-stone-600">Your submissions are checked by the ABSU Trade team before points count.</p></Card>}
 {joined?<section><h2 className="mb-3 text-xl font-bold">Official activities</h2><div className="space-y-3">{(activities??[]).map(a=><Card key={a.id} className="space-y-3 p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold">{a.title}</h3><p className="mt-1 text-sm text-stone-600">{a.description}</p><p className="mt-1 text-xs text-stone-500">Maximum {a.max_per_user} submission(s)</p></div><Badge tone="green">{a.points} pts</Badge></div><form action={submitChallengeProof} className="space-y-2"><input type="hidden" name="activity_id" value={a.id}/><input name="proof_url" type="url" required placeholder="Proof link (public URL)" className="h-11 w-full rounded-xl border border-stone-300 px-3 text-sm"/><input name="note" maxLength={500} placeholder="Short explanation (optional)" className="h-11 w-full rounded-xl border border-stone-300 px-3 text-sm"/><SubmitButton size="sm" disabled={!open}>Submit for review</SubmitButton></form></Card>)}</div></section>:null}
 <section><h2 className="mb-3 text-xl font-bold">Your submissions</h2>{submissions?.length?<div className="space-y-2">{submissions.map(s=><Card key={s.id} className="flex justify-between gap-3 p-3"><div><p className="font-medium">{Array.isArray(s.campus_challenge_activities)?s.campus_challenge_activities[0]?.title:"Activity"}</p><p className="text-xs text-stone-500">{s.admin_note??"Awaiting review"}</p></div><Badge tone={s.status==="approved"?"green":s.status==="rejected"?"red":"amber"}>{s.status} · {s.awarded_points} pts</Badge></Card>)}</div>:<p className="text-sm text-stone-500">No submissions yet.</p>}</section>
 <section><h2 className="mb-3 text-xl font-bold">Leaderboard · Top 10</h2>{ranking.length?<ol className="space-y-2">{ranking.map(([id,p],i)=><li key={id} className="flex justify-between rounded-xl border bg-white p-3"><span>{i+1}. {p.name}</span><strong>{p.points} pts</strong></li>)}</ol>:<p className="text-sm text-stone-500">The leaderboard will appear after the first proofs are approved.</p>}</section>
 <Card className="p-5"><h2 className="font-bold">Awards for the top three</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-stone-600"><li>1st place: Champion certificate, winner badge and ABSU Trade homepage spotlight.</li><li>2nd place: Runner-up certificate and winner badge.</li><li>3rd place: Third-place certificate and winner badge.</li></ul><p className="mt-2 text-xs text-stone-500">These are recognition awards; no cash prize or physical gift is promised.</p></Card></div>;
}
