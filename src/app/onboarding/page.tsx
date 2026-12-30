import { redirect } from "next/navigation";
import { getRoles, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Choose your ABSU Trade workspace", robots: { index: false } };

export default async function OnboardingRouter() {
  const user = await requireUser("/onboarding");
  const supabase = await createClient();
  const [{ data: intent }, roles] = await Promise.all([
    supabase.from("account_intents").select("requested_role").eq("user_id", user.id).maybeSingle(),
    getRoles(user.id),
  ]);

  if (intent?.requested_role === "hux_agent" || roles.includes("hux_agent")) redirect("/hux/onboarding");
  if (intent?.requested_role === "seller") redirect("/seller/apply");
  if (roles.includes("admin")) redirect("/admin");
  if (roles.includes("seller")) redirect("/seller");
  redirect("/dashboard");
}
