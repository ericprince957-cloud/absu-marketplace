"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function updateOwnAccommodation(formData: FormData) {
  const user = await requireUser("/seller");
  const id = String(formData.get("id") ?? "");
  const action = String(formData.get("action") ?? "");
  if (!id || !["occupied", "renew"].includes(action)) throw new Error("Invalid accommodation update.");
  const supabase = await createClient();
  const { data: listing, error: lookupError } = await supabase
    .from("accommodation_listings")
    .select("status,expires_at")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (lookupError || !listing || listing.status !== "approved") throw new Error("Only your approved accommodation listings can be updated.");
  const values = action === "occupied"
    ? { status: "occupied" }
    : {
        status: "pending",
        expires_at: new Date(Math.max(Date.now(), new Date(listing.expires_at).getTime()) + 45 * 24 * 60 * 60 * 1000).toISOString(),
      };
  const { error } = await supabase.from("accommodation_listings").update(values).eq("id", id).eq("owner_id", user.id);
  if (error) throw new Error("Could not update this accommodation listing.");
  revalidatePath("/seller");
  revalidatePath("/lodges");
  revalidatePath("/admin/accommodations");
}
