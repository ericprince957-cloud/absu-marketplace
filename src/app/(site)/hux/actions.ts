"use server";

import { revalidatePath } from "next/cache";
import { requireUser, getRoles } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fail, success, type ActionState } from "@/lib/action-state";

export async function saveHuxAgentProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/hux/onboarding");
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) return fail("This account is not registered as a Hux Agent.");

  const fullName = String(formData.get("full_name") ?? "").trim();
  const agencyName = String(formData.get("agency_name") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const serviceAreas = String(formData.get("service_areas") ?? "").split(",").map((value) => value.trim()).filter(Boolean).slice(0, 20);
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const whatsapp = String(formData.get("whatsapp") ?? "").trim();

  if (fullName.length < 2 || location.length < 2 || phone.replace(/\D/g, "").length < 10) {
    return fail("Enter your full name, operating location and a valid phone number.");
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid public contact email.");

  const supabase = await createClient();
  const { error } = await supabase.from("hux_agents").update({
    full_name: fullName,
    agency_name: agencyName || null,
    bio: bio || null,
    location,
    service_areas: serviceAreas,
    phone,
    email: email || null,
    whatsapp: whatsapp || null,
    show_phone: formData.get("show_phone") === "on",
    show_email: formData.get("show_email") === "on",
    show_whatsapp: formData.get("show_whatsapp") === "on",
    updated_at: new Date().toISOString(),
  }).eq("user_id", user.id);

  if (error) {
    console.error("[hux] profile update failed:", error.message);
    return fail("We could not save your agent profile. Please try again.");
  }

  revalidatePath("/hux/onboarding");
  revalidatePath("/hux/dashboard");
  return success("Your Hux Agent profile has been saved. Submit your verification document for admin review.");
}
