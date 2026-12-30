import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader, Card } from "@/components/ui/card";
import { requireUser, getRoles } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { HuxAgentProfileForm } from "@/components/hux/hux-agent-profile-form";
import { HuxVerificationUpload } from "@/components/hux/hux-verification-upload";
import { HuxSubscriptionButton } from "@/components/hux/hux-subscription-button";

export const metadata: Metadata = { title: "Hux Agent onboarding", robots: { index: false } };

export default async function HuxOnboardingPage({ searchParams }: { searchParams: Promise<{ payment?: string }> }) {
  const user = await requireUser("/hux/onboarding");
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) redirect("/dashboard");
  const supabase = await createClient();
  const [{ data: agent }, { data: subscription }] = await Promise.all([
    supabase.from("hux_agents").select("full_name,agency_name,bio,location,service_areas,phone,email,whatsapp,show_phone,show_email,show_whatsapp,verification_status,verification_document_path,verification_note,automated_check_status,automated_check_notes").eq("user_id", user.id).maybeSingle(),
    supabase.from("hux_agent_subscriptions").select("period_end,status").eq("user_id", user.id).eq("status", "active").gt("period_end", new Date().toISOString()).order("period_end", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (!agent) redirect("/dashboard");
  const params = await searchParams;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="Set up your Hux Agent profile" description="Build your professional accommodation profile, submit verification, then activate your 30-day subscription." />
      {params.payment === "success" ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">Your Hux subscription payment was confirmed.</p> : params.payment === "pending" ? <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">We are still confirming your payment. Do not pay again if your bank has already charged you.</p> : null}
      <Card className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wide text-brand-700">Verification status</p>
        <h2 className="text-xl font-bold capitalize text-stone-950">{agent.verification_status.replaceAll("_"," ")}</h2>
        {agent.verification_note ? <p className="text-sm text-stone-600">Admin note: {agent.verification_note}</p> : null}
        {agent.automated_check_status !== "pending" ? <div className="rounded-xl bg-stone-50 p-3 text-sm"><p className="font-semibold">Automated pre-check: {agent.automated_check_status}</p>{agent.automated_check_notes?.length ? <ul className="mt-2 list-disc pl-5 text-xs text-amber-900">{agent.automated_check_notes.map((note: string) => <li key={note}>{note}</li>)}</ul> : <p className="mt-1 text-xs text-stone-600">No duplicate details or document signals were found. Admin review is still required.</p>}</div> : null}
        {agent.verification_status === "verified" ? <p className="text-sm text-emerald-800">Your professional profile has been verified.</p> : <p className="text-sm text-stone-600">Submit your details and verification document. An administrator will review your application.</p>}
      </Card>
      <Card><HuxAgentProfileForm profile={agent} /></Card>
      <HuxVerificationUpload hasDocument={Boolean(agent.verification_document_path)} />
      {agent.verification_status === "verified" ? (
        <Card className="space-y-3">
          <div><h2 className="text-xl font-bold text-stone-950">Activate your Hux Agent subscription</h2><p className="mt-1 text-sm text-stone-600">₦1,500 for 30 days. Your public profile and listing tools activate after payment confirmation.</p></div>
          {subscription ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">Subscription active until {new Date(subscription.period_end).toLocaleDateString("en-NG")}.</p> : <HuxSubscriptionButton />}
        </Card>
      ) : null}
    </div>
  );
}
