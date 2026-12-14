"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function updateOwnAccommodation(formData: FormData) {
  const user = await requireUser("/seller");
  const id = String(formData.get("id") ?? "");
  const action = String(formData.get("action") ?? "");
  if (!id || !["occupied", "renew"].includes(action)) throw new Error("Invalid accommodation update.");
  const values = action === "occupied"
    ? { status: "occupied" }
    : { status: "pending", expires_at: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString() };
  const supabase = await createClient();
  const { error } = await supabase.from("accommodation_listings").update(values).eq("id", id).eq("owner_id", user.id);
  if (error) throw new Error("Could not update this accommodation listing.");
  revalidatePath("/seller");
  revalidatePath("/lodges");
  revalidatePath("/admin/accommodations");
}
