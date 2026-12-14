"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const allowed = new Set(["approved", "rejected", "occupied", "archived"]);

export async function moderateAccommodation(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !allowed.has(status)) throw new Error("Invalid accommodation moderation request.");
  const supabase = await createClient();
  const { error } = await supabase.from("accommodation_listings").update({ status }).eq("id", id);
  if (error) throw new Error("Could not update accommodation status.");
  revalidatePath("/admin");
  revalidatePath("/admin/accommodations");
  revalidatePath("/lodges");
}
