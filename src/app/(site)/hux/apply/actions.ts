"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser, getRoles } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function applyToHuxAgent(): Promise<void> {
  const user = await requireUser("/hux/apply");
  const roles = await getRoles(user.id);
  if (roles.includes("hux_agent")) redirect("/hux/onboarding");

  const supabase = await createClient();
  const { data: profile, error: profileError } = await supabase.from("profiles")
    .select("full_name,phone").eq("id", user.id).maybeSingle();
  if (profileError || !profile) throw new Error("We could not load your ABSU Trade profile.");

  const admin = createAdminClient();
  const { error: roleError } = await admin.from("user_roles").insert({ user_id: user.id, role: "hux_agent" });
  if (roleError && !roleError.message.toLowerCase().includes("duplicate")) {
    console.error("[hux] role application failed:", roleError.message);
    throw new Error("We could not add the Hux Agent role. Please try again.");
  }

  const { error: agentError } = await admin.from("hux_agents").upsert({
    user_id: user.id,
    full_name: profile.full_name?.trim() || user.email || "Hux Agent",
    phone: profile.phone ?? null,
    email: user.email ?? null,
    verification_status: "pending",
  }, { onConflict: "user_id" });
  if (agentError) {
    console.error("[hux] agent profile creation failed:", agentError.message);
    throw new Error("The Hux Agent profile could not be created. Contact ABSU Trade support.");
  }

  revalidatePath("/hux");
  revalidatePath("/dashboard");
  redirect("/hux/onboarding");
}
