"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function reviewHuxAgent(formData: FormData): Promise<void> {
  await requireAdmin();
  const userId = String(formData.get("user_id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);
  if (!UUID.test(userId) || !["approve","reject"].includes(decision)) return;
  if (decision === "reject" && note.length < 3) throw new Error("Add a short reason before rejecting an agent.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("review_hux_agent", {
    p_user_id: userId,
    p_approve: decision === "approve",
    p_note: note || null,
  });
  if (error) {
    console.error("[admin] review_hux_agent failed:", error.message);
    throw new Error("Could not update this Hux Agent application. Please try again.");
  }

  revalidatePath("/admin/hux-agents");
  revalidatePath("/admin");
  revalidatePath("/hux/dashboard");
}
