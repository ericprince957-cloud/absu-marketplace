"use server";

import { revalidatePath } from "next/cache";
import { requireUser, getRoles } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function updateHuxPropertyAvailability(formData: FormData): Promise<void> {
  const user = await requireUser("/hux/dashboard/properties");
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) return;

  const listingId = String(formData.get("listing_id") ?? "");
  const nextStatus = String(formData.get("availability_status") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(listingId)) return;
  if (!["available","limited","pending_inspection","rented","sold","unconfirmed"].includes(nextStatus)) return;

  const supabase = await createClient();
  const { data: listing } = await supabase.from("accommodation_listings")
    .select("id,owner_id,availability_status")
    .eq("id", listingId).eq("owner_id", user.id).maybeSingle();
  if (!listing) return;

  const now = new Date();
  const isAvailable = ["available","limited","pending_inspection"].includes(nextStatus);
  const nextConfirmation = isAvailable ? new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString() : null;
  const update = {
    availability_status: nextStatus,
    last_confirmed_at: now.toISOString(),
    next_confirmation_at: nextConfirmation,
    reminder_stage: 0,
    rented_at: nextStatus === "rented" ? now.toISOString() : null,
    sold_at: nextStatus === "sold" ? now.toISOString() : null,
  };
  const { error } = await supabase.from("accommodation_listings").update(update).eq("id", listingId).eq("owner_id", user.id);
  if (error) {
    console.error("[hux] availability update failed:", error.message);
    throw new Error("Could not update property availability.");
  }

  const admin = createAdminClient();
  await admin.from("accommodation_availability_events").insert({
    listing_id: listingId,
    actor_id: user.id,
    previous_status: listing.availability_status,
    new_status: nextStatus,
  });
  await admin.from("notifications").insert({
    user_id: user.id,
    title: "Property availability updated",
    body: "Your listing status is now " + nextStatus.replaceAll("_"," ") + ".",
    link: "/hux/dashboard/properties",
  });

  revalidatePath("/hux/dashboard/properties");
  revalidatePath("/lodges");
  revalidatePath("/lodges/" + listingId);
  revalidatePath("/hux/agents/" + user.id);
}
