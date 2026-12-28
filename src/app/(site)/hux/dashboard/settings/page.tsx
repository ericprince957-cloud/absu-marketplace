import { redirect } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/card";
import { requireUser, getRoles } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { HuxAgentProfileForm } from "@/components/hux/hux-agent-profile-form";

export const metadata = { title: "Agent profile and settings", robots: { index: false } };

export default async function HuxSettingsPage() {
  const user = await requireUser("/hux/dashboard/settings");
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) redirect("/dashboard");
  const supabase = await createClient();
  const { data: agent } = await supabase.from("hux_agents").select("full_name,agency_name,bio,location,service_areas,phone,email,whatsapp,show_phone,show_email,show_whatsapp").eq("user_id", user.id).maybeSingle();
  if (!agent) redirect("/hux/onboarding");
  return <div className="space-y-5"><PageHeader title="Agent profile & settings" description="Control the professional details and contact methods customers can see." /><Card><HuxAgentProfileForm profile={agent} showVisibilityControls /></Card></div>;
}
