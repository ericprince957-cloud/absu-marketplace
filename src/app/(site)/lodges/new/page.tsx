import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { PageHeader } from "@/components/ui/card";
import { requireUser, getRoles } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Post accommodation" };

function normalize(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();
}

async function submitAccommodation(formData: FormData) {
  "use server";
  const user = await requireUser("/lodges/new");
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) redirect("/hux/onboarding");

  const supabase = await createClient();
  const [{ data: agent }, { data: subscription }] = await Promise.all([
    supabase.from("hux_agents").select("phone,whatsapp,verification_status").eq("user_id", user.id).maybeSingle(),
    supabase.from("hux_agent_subscriptions").select("id").eq("user_id", user.id).eq("status", "active").gt("period_end", new Date().toISOString()).limit(1).maybeSingle(),
  ]);
  if (agent?.verification_status !== "verified") redirect("/hux/onboarding");
  if (!subscription) redirect("/hux/dashboard?subscription=required");
  if (!agent.phone || agent.phone.replace(/\D/g, "").length < 10) redirect("/hux/dashboard/settings?error=phone");

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const neighbourhood = String(formData.get("neighbourhood") ?? "").trim();
  const listingType = String(formData.get("listing_type") ?? "single_room");
  const rent = Number(formData.get("rent_amount"));
  if (title.length < 8 || description.length < 20 || neighbourhood.length < 2 || !Number.isFinite(rent) || rent <= 0) redirect("/lodges/new?error=invalid");

  // Warn against re-posting a property that was already listed, including rented/sold listings.
  const { data: previous } = await supabase.from("accommodation_listings")
    .select("id,title,neighbourhood,listing_type,availability_status,status")
    .eq("owner_id", user.id)
    .eq("neighbourhood", neighbourhood)
    .eq("listing_type", listingType)
    .limit(100);
  const duplicate = (previous ?? []).find((row) => normalize(row.title) === normalize(title));
  if (duplicate) redirect("/hux/dashboard/properties?duplicate=1&existing=" + duplicate.id);

  const facilities = String(formData.get("facilities") ?? "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 20);
  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0 && (!photo.type.startsWith("image/") || photo.size > 5 * 1024 * 1024)) redirect("/lodges/new?error=photo");

  const now = new Date();
  const nextConfirmation = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const { data: created, error } = await supabase.from("accommodation_listings").insert({
    owner_id: user.id,
    advertiser_type: "agent",
    title,
    description,
    campus: String(formData.get("campus") ?? "uturu"),
    neighbourhood,
    listing_type: listingType,
    rent_amount: rent,
    payment_period: String(formData.get("payment_period") ?? "yearly"),
    spaces: Math.max(1, Math.min(100, Math.floor(Number(formData.get("spaces")) || 1))),
    facilities,
    // These fields remain private; public access is controlled by Hux profile visibility settings.
    contact_phone: agent.phone,
    contact_whatsapp: agent.whatsapp,
    available_from: String(formData.get("available_from") ?? "") || null,
    status: "pending",
    availability_status: "available",
    last_confirmed_at: now.toISOString(),
    next_confirmation_at: nextConfirmation.toISOString(),
    reminder_stage: 0,
    image_paths: [],
  }).select("id").single();

  if (error || !created) {
    console.error("[hux] accommodation submission failed:", error?.message);
    redirect("/lodges/new?error=submit");
  }

  if (photo instanceof File && photo.size > 0) {
    const extension = photo.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8) || "jpg";
    const path = user.id + "/" + created.id + "/" + randomUUID() + "." + extension;
    const { error: uploadError } = await supabase.storage.from("accommodation-images").upload(path, photo, { contentType: photo.type, upsert: false });
    if (uploadError) console.error("[hux] accommodation photo upload failed:", uploadError.message);
    else {
      const { error: imageUpdateError } = await supabase.from("accommodation_listings").update({ image_paths: [path] }).eq("id", created.id).eq("owner_id", user.id);
      if (imageUpdateError) console.error("[hux] accommodation photo path update failed:", imageUpdateError.message);
    }
  }

  revalidatePath("/lodges");
  revalidatePath("/hux/dashboard/properties");
  revalidatePath("/admin/accommodations");
  redirect("/hux/dashboard/properties?submitted=1");
}

export default async function NewLodgePage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await requireUser("/lodges/new");
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) redirect("/hux");
  const supabase = await createClient();
  const [{ data: agent }, { data: subscription }] = await Promise.all([
    supabase.from("hux_agents").select("verification_status,phone").eq("user_id", user.id).maybeSingle(),
    supabase.from("hux_agent_subscriptions").select("id").eq("user_id", user.id).eq("status", "active").gt("period_end", new Date().toISOString()).limit(1).maybeSingle(),
  ]);
  if (agent?.verification_status !== "verified") redirect("/hux/onboarding");
  if (!subscription) redirect("/hux/dashboard?subscription=required");
  const { error } = await searchParams;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader title="Add an accommodation listing" description="Publish a property for students searching around ABSU. Every new listing is reviewed before appearing publicly." />
      {error ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800">{error === "invalid" ? "Check the required fields and try again." : error === "photo" ? "Choose an image under 5 MB." : "We could not submit your listing. Please try again."}</p> : null}
      <form action={submitAccommodation} className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
        <label className="block text-sm font-semibold">Listing title<input name="title" required minLength={8} maxLength={120} placeholder="e.g. Spacious single room near ABSU gate" className="mt-1.5 min-h-12 w-full rounded-xl border border-stone-200 bg-white px-3 font-normal" /></label>
        <label className="block text-sm font-semibold">Description<textarea name="description" required minLength={20} maxLength={2500} rows={4} className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white p-3 font-normal" /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">Accommodation type<select name="listing_type" className="mt-1.5 min-h-12 w-full rounded-xl border border-stone-200 bg-white px-3 font-normal"><option value="single_room">Single room</option><option value="bed_space">Bed space</option><option value="full_lodge">Full lodge</option></select></label>
          <label className="block text-sm font-semibold">Campus<select name="campus" className="mt-1.5 min-h-12 w-full rounded-xl border border-stone-200 bg-white px-3 font-normal"><option value="uturu">ABSU Uturu</option><option value="aba">Aba</option><option value="umuahia">Umuahia</option></select></label>
          <label className="block text-sm font-semibold">Neighbourhood<input name="neighbourhood" required minLength={2} maxLength={120} placeholder="e.g. Uturu" className="mt-1.5 min-h-12 w-full rounded-xl border border-stone-200 bg-white px-3 font-normal" /></label>
          <label className="block text-sm font-semibold">Rent (₦)<input name="rent_amount" type="number" min="1" max="100000000" step="100" required className="mt-1.5 min-h-12 w-full rounded-xl border border-stone-200 bg-white px-3 font-normal" /></label>
          <label className="block text-sm font-semibold">Payment period<select name="payment_period" className="mt-1.5 min-h-12 w-full rounded-xl border border-stone-200 bg-white px-3 font-normal"><option value="yearly">Yearly</option><option value="semester">Semester</option><option value="monthly">Monthly</option><option value="one_time">One-time</option></select></label>
          <label className="block text-sm font-semibold">Spaces available<input name="spaces" type="number" min="1" max="100" defaultValue="1" className="mt-1.5 min-h-12 w-full rounded-xl border border-stone-200 bg-white px-3 font-normal" /></label>
          <label className="block text-sm font-semibold">Available from<input name="available_from" type="date" className="mt-1.5 min-h-12 w-full rounded-xl border border-stone-200 bg-white px-3 font-normal" /></label>
        </div>
        <label className="block text-sm font-semibold">Facilities (comma separated)<input name="facilities" placeholder="Water, electricity, security" className="mt-1.5 min-h-12 w-full rounded-xl border border-stone-200 bg-white px-3 font-normal" /></label>
        <label className="block text-sm font-semibold">Accommodation photo (optional, max 5 MB)<input name="photo" type="file" accept="image/*" className="mt-1.5 min-h-12 w-full rounded-xl border border-stone-200 bg-white p-2 text-sm font-normal" /></label>
        <div className="rounded-xl bg-brand-50 p-3 text-xs leading-5 text-brand-900">Your public phone, email and WhatsApp visibility is controlled in your Hux Agent profile settings. Private contact fields are not exposed in the listing. Confirm availability every 7 days; unconfirmed listings are hidden after 30 days. Re-listing a property that already exists in your account is blocked to prevent duplicates.</div>
        <button className="h-12 w-full rounded-full bg-brand-700 font-bold text-white hover:bg-brand-800">Submit for review</button>
      </form>
    </div>
  );
}
