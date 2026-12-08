"use server";
import { revalidatePath } from "next/cache";
import { requireUser, requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function joinCampusChallenge() {
  const user = await requireUser("/challenge");
  const db = await createClient();
  const { data: event } = await db.from("campus_challenges").select("id,status").eq("slug","campus-challenge-2026").single();
  if (!event || event.status !== "open") return;
  await db.from("campus_challenge_participants").upsert({ challenge_id:event.id,user_id:user.id },{onConflict:"challenge_id,user_id",ignoreDuplicates:true});
  revalidatePath("/challenge");
}
export async function submitChallengeProof(formData: FormData) {
  const user = await requireUser("/challenge");
  const activityId = String(formData.get("activity_id") ?? "");
  const proof = String(formData.get("proof_url") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim().slice(0,500);
  if (!/^[0-9a-f-]{36}$/i.test(activityId) || !/^https:\/\//i.test(proof) || proof.length>1000) return;
  const db = await createClient();
  const { data:event } = await db.from("campus_challenges").select("id,status,starts_at,ends_at").eq("slug","campus-challenge-2026").single();
  if (!event || event.status!=="open" || Date.now()<Date.parse(event.starts_at) || Date.now()>Date.parse(event.ends_at)) return;
  const { data:activity } = await db.from("campus_challenge_activities").select("id,max_per_user").eq("id",activityId).eq("challenge_id",event.id).eq("is_active",true).single();
  if (!activity) return;
  const { count } = await db.from("campus_challenge_submissions").select("id",{count:"exact",head:true}).eq("challenge_id",event.id).eq("activity_id",activityId).eq("user_id",user.id).neq("status","rejected");
  if ((count ?? 0) >= activity.max_per_user) return;
  await db.from("campus_challenge_submissions").insert({challenge_id:event.id,activity_id:activity.id,user_id:user.id,proof_url:proof,note,status:"pending",awarded_points:0});
  revalidatePath("/challenge");
}
export async function reviewChallengeSubmission(formData: FormData) {
  const admin=await requireAdmin();
  const id=String(formData.get("submission_id")??"");
  const decision=String(formData.get("decision")??"");
  const note=String(formData.get("admin_note")??"").trim().slice(0,500);
  if(!/^[0-9a-f-]{36}$/i.test(id)||!["approve","reject"].includes(decision)) return;
  const db=await createClient();
  const {data:s}=await db.from("campus_challenge_submissions").select("id,challenge_id,activity_id,status,campus_challenge_activities(points)").eq("id",id).single();
  if(!s||s.status!=="pending") return;
  const activity=Array.isArray(s.campus_challenge_activities)?s.campus_challenge_activities[0]:s.campus_challenge_activities;
  await db.from("campus_challenge_submissions").update({status:decision==="approve"?"approved":"rejected",awarded_points:decision==="approve"?(activity?.points??0):0,admin_note:note||null,reviewed_by:admin.id,reviewed_at:new Date().toISOString()}).eq("id",id).eq("status","pending");
  revalidatePath("/admin/challenge"); revalidatePath("/challenge");
}

export async function finalizeCampusChallengeAwards() {
  await requireAdmin();
  const db=await createClient();
  const {data:event}=await db.from("campus_challenges").select("id").eq("slug","campus-challenge-2026").single();
  if(!event) return;
  const {data:rows}=await db.from("campus_challenge_submissions").select("user_id,awarded_points").eq("challenge_id",event.id).eq("status","approved");
  const totals=new Map<string,number>();
  for(const row of rows??[]) totals.set(row.user_id,(totals.get(row.user_id)??0)+row.awarded_points);
  const winners=[...totals.entries()].filter(([,points])=>points>=45).sort((a,b)=>b[1]-a[1]).slice(0,3);
  if (!winners.length) {
    await db.from("campus_challenges")
      .update({ status: "finalized", updated_at: new Date().toISOString() })
      .eq("id", event.id);
    revalidatePath("/admin/challenge");
    revalidatePath("/challenge");
    return;
  }
  const titles=["Campus Challenge Champion","Campus Challenge Runner-up","Campus Challenge Third Place"];
  const descriptions=["Minimum qualifying score: 45 points. Cash prize: ₦5,000, plus digital champion certificate, winner badge and homepage spotlight. Winner must submit bank details privately after final verification.","Minimum qualifying score: 45 points. Cash prize: ₦2,500, plus digital runner-up certificate and winner badge. Winner must submit bank details privately after final verification.","Minimum qualifying score: 45 points. Digital third-place certificate and winner badge."];
  const {error}=await db.from("campus_challenge_awards").upsert(winners.map(([user_id],i)=>({challenge_id:event.id,user_id,place:i+1,award_title:titles[i],award_description:descriptions[i]})),{onConflict:"challenge_id,place"});
  if(error){console.error("[challenge] award finalization failed",error.message);return;}
  await db.from("campus_challenges").update({status:"finalized",updated_at:new Date().toISOString()}).eq("id",event.id);
  revalidatePath("/admin/challenge"); revalidatePath("/challenge");
}
