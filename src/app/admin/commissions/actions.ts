"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function setCommissionStatus(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("commission_id") ?? "");
  const status = String(formData.get("status") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(id) || !["paid","failed","refunded","adjusted"].includes(status) || note.length < 3) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_commission_status", {
    p_commission_id: id,
    p_status: status,
    p_note: note,
  });
  if (error) {
    console.error("[admin] commission status update failed:", error.message);
    throw new Error("Could not update the commission status.");
  }
  revalidatePath("/admin/commissions");
  revalidatePath("/seller/sales");
}
