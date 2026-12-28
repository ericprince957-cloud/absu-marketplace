import { redirect } from "next/navigation";
import { PageHeader, Card } from "@/components/ui/card";
import { getRoles, getUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { applyToHuxAgent } from "./actions";

export const metadata = { title: "Apply to become a Hux Agent", robots: { index: false } };

export default async function HuxApplyPage() {
  const user = await getUser();
  if (!user) redirect("/register?role=hux_agent");
  const roles = await getRoles(user.id);
  if (roles.includes("hux_agent")) redirect("/hux/onboarding");
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("full_name,phone").eq("id", user.id).maybeSingle();

  return <div className="mx-auto max-w-xl space-y-5">
    <PageHeader title="Become a Hux Agent" description="Use your existing ABSU Trade account to apply. You do not need to create a second account." />
    <Card className="space-y-3">
      <p className="text-sm leading-6 text-stone-700">We will add the Hux Agent role to your account and create a separate agent profile. Your existing products, orders, seller role and account history will remain unchanged.</p>
      <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-950"><strong>Next steps:</strong> Complete your professional profile, submit a verification document, wait for admin approval, then activate the ₦1,500 / 30-day subscription.</div>
      <form action={applyToHuxAgent}><button className="h-12 w-full rounded-xl bg-brand-800 px-5 text-sm font-bold text-white">Apply with this account</button></form>
      {profile?.full_name ? <p className="text-xs text-stone-500">Current account: {profile.full_name}</p> : null}
    </Card>
  </div>;
}
