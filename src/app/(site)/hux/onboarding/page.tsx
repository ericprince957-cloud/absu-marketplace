import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Hux Agent onboarding", robots: { index: false } };

export default async function HuxOnboardingPage() {
  const user = await requireUser("/hux/onboarding");
  const supabase = await createClient();
  const { data: agent } = await supabase.from("hux_agents").select("verification_status,full_name").eq("user_id", user.id).maybeSingle();
  if (!agent) redirect("/dashboard");

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader title="Set up your Hux Agent profile" description="Your account has been created. Complete your professional details and verification before your agent profile goes public." />
      <div className="rounded-2xl border border-brand-200 bg-brand-50 p-5">
        <p className="font-bold text-brand-950">Next: complete your agent profile</p>
        <p className="mt-2 text-sm leading-6 text-brand-900">You will add your agency details, operating locations and verification documents. Your public phone, email and WhatsApp visibility will be controlled separately in Settings.</p>
        <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-brand-800">Current verification: {agent.verification_status.replaceAll("_", " ")}</p>
      </div>
      <p className="text-sm text-stone-600">Agent profile forms, identity checks and Paystack subscription checkout are being connected in the Hux onboarding workflow.</p>
    </div>
  );
}
