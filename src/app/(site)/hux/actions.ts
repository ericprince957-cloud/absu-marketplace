"use server";

import { revalidatePath } from "next/cache";
import { requireUser, getRoles } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fail, success, type ActionState } from "@/lib/action-state";
import { createAdminClient } from "@/lib/supabase/admin";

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
  const { data: current, error: readError } = await supabase.from("hux_agents")
    .select("full_name,agency_name,phone,email,location,show_phone,show_email,show_whatsapp,verification_status,automated_check_status,automated_check_notes")
    .eq("user_id", user.id).maybeSingle();
  if (readError || !current) return fail("We could not load your current agent profile. Please refresh and try again.");

  const sensitiveChanged =
    String(current.full_name ?? "").trim() !== fullName ||
    String(current.agency_name ?? "").trim() !== agencyName ||
    String(current.phone ?? "").replace(/\D/g, "") !== phone.replace(/\D/g, "") ||
    String(current.email ?? "").trim().toLowerCase() !== (email || "").toLowerCase() ||
    String(current.location ?? "").trim().toLowerCase() !== location.toLowerCase();

  const update: Record<string, unknown> = {
    full_name: fullName,
    agency_name: agencyName || null,
    bio: bio || null,
    location,
    service_areas: serviceAreas,
    phone,
    email: email || null,
    whatsapp: whatsapp || null,
    ...(formData.has("visibility_controls_present") ? {
      show_phone: formData.get("show_phone") === "on",
      show_email: formData.get("show_email") === "on",
      show_whatsapp: formData.get("show_whatsapp") === "on",
    } : {
      show_phone: current.show_phone,
      show_email: current.show_email,
      show_whatsapp: current.show_whatsapp,
    }),
    updated_at: new Date().toISOString(),
  };
  if (sensitiveChanged && ["verified","reviewing"].includes(current.verification_status)) {
    update.verification_status = "pending";
    update.automated_check_status = "pending";
    update.automated_check_notes = [];
    update.verification_note = "Your name, agency, contact or location details changed. Please submit verification again.";
    update.verified_at = null;
    update.verified_by = null;
  }

  const admin = createAdminClient();
  const { error } = await admin.from("hux_agents").update(update).eq("user_id", user.id);
  if (error) {
    console.error("[hux] profile update failed:", error.message);
    return fail("We could not save your agent profile. Please try again.");
  }

  revalidatePath("/hux/onboarding");
  revalidatePath("/hux/dashboard");
  revalidatePath("/hux/dashboard/settings");
  return success(sensitiveChanged && ["verified","reviewing"].includes(current.verification_status)
    ? "Your profile was saved. Because verified details changed, your public verification is paused until you resubmit your document and an administrator reviews it."
    : "Your Hux Agent profile has been saved.");
}


export async function submitPropertyEnquiry(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/lodges");
  const listingId = String(formData.get("listing_id") ?? "");
  const message = String(formData.get("message") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(listingId)) return fail("This property listing is invalid.");
  if (message.length < 5 || message.length > 1500) return fail("Write an enquiry between 5 and 1,500 characters.");

  const supabase = await createClient();
  const { data: listing } = await supabase.from("accommodation_listings")
    .select("id,owner_id,status,availability_status")
    .eq("id", listingId).maybeSingle();
  if (!listing || listing.status !== "approved" || ["rented","sold","unconfirmed"].includes(String(listing.availability_status ?? ""))) {
    return fail("This property is no longer accepting enquiries.");
  }
  if (listing.owner_id === user.id) return fail("You cannot enquire about your own property.");

  const { error } = await supabase.from("property_enquiries").insert({
    listing_id: listing.id,
    agent_id: listing.owner_id,
    customer_id: user.id,
    message,
    preferred_contact: "platform",
  });
  if (error) {
    console.error("[hux] property enquiry failed:", error.message);
    return fail("We could not send your enquiry. Please try again.");
  }
  const admin = createAdminClient();
  await admin.from("notifications").insert({
    user_id: listing.owner_id,
    title: "New accommodation enquiry",
    body: "A student has sent an enquiry about one of your properties. Reply from your Hux dashboard.",
    link: "/hux/dashboard/enquiries",
  });
  revalidatePath("/hux/dashboard/enquiries");
  return success("Your enquiry has been sent through ABSU Trade. Check your account for the agent's reply.");
}

export async function requestPropertyViewing(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/lodges");
  const listingId = String(formData.get("listing_id") ?? "");
  const requestedForRaw = String(formData.get("requested_for") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  const requestedFor = new Date(requestedForRaw + ":00+01:00");
  if (!/^[0-9a-f-]{36}$/i.test(listingId)) return fail("This property listing is invalid.");
  if (!Number.isFinite(requestedFor.getTime()) || requestedFor.getTime() <= Date.now()) return fail("Choose a future viewing date and time.");

  const supabase = await createClient();
  const { data: listing } = await supabase.from("accommodation_listings")
    .select("id,owner_id,status,availability_status")
    .eq("id", listingId).maybeSingle();
  if (!listing || listing.status !== "approved" || ["rented","sold","unconfirmed"].includes(String(listing.availability_status ?? ""))) {
    return fail("This property is no longer accepting viewing requests.");
  }
  if (listing.owner_id === user.id) return fail("You cannot request a viewing for your own property.");

  const { error } = await supabase.from("property_viewing_requests").insert({
    listing_id: listing.id,
    agent_id: listing.owner_id,
    customer_id: user.id,
    requested_for: requestedFor.toISOString(),
    note: note || null,
  });
  if (error) {
    console.error("[hux] viewing request failed:", error.message);
    return fail("We could not send your viewing request. Please try again.");
  }
  const admin = createAdminClient();
  await admin.from("notifications").insert({
    user_id: listing.owner_id,
    title: "New property viewing request",
    body: "A student has requested a viewing for one of your properties.",
    link: "/hux/dashboard/viewings",
  });
  revalidatePath("/hux/dashboard/viewings");
  return success("Your viewing request has been sent through ABSU Trade.");
}

export async function replyToPropertyEnquiry(formData: FormData): Promise<void> {
  const user = await requireUser("/hux/dashboard/enquiries");
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) return;
  const enquiryId = String(formData.get("enquiry_id") ?? "");
  const response = String(formData.get("agent_response") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(enquiryId) || response.length < 2 || response.length > 1500) return;

  const supabase = await createClient();
  const { data: enquiry } = await supabase.from("property_enquiries")
    .select("id,customer_id").eq("id", enquiryId).eq("agent_id", user.id).maybeSingle();
  if (!enquiry) return;
  const { error } = await supabase.from("property_enquiries").update({
    agent_response: response, status: "responded", responded_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  }).eq("id", enquiryId).eq("agent_id", user.id);
  if (error) {
    console.error("[hux] enquiry reply failed:", error.message);
    return;
  }
  const admin = createAdminClient();
  await admin.from("notifications").insert({
    user_id: enquiry.customer_id,
    title: "Your accommodation enquiry has a reply",
    body: "The Hux Agent has replied to your enquiry. View it in your ABSU Trade account.",
    link: "/dashboard/property-enquiries",
  });
  revalidatePath("/hux/dashboard/enquiries");
  revalidatePath("/dashboard/property-enquiries");
}

export async function updatePropertyViewingStatus(formData: FormData): Promise<void> {
  const user = await requireUser("/hux/dashboard/viewings");
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) return;
  const requestId = String(formData.get("request_id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(requestId) || !["confirmed","rescheduled","completed","declined"].includes(status)) return;

  const supabase = await createClient();
  const { data: viewing } = await supabase.from("property_viewing_requests")
    .select("id,customer_id").eq("id", requestId).eq("agent_id", user.id).maybeSingle();
  if (!viewing) return;
  const { error } = await supabase.from("property_viewing_requests").update({ status, updated_at: new Date().toISOString() })
    .eq("id", requestId).eq("agent_id", user.id);
  if (error) {
    console.error("[hux] viewing status update failed:", error.message);
    return;
  }
  const admin = createAdminClient();
  await admin.from("notifications").insert({
    user_id: viewing.customer_id,
    title: "Your property viewing was updated",
    body: "Your viewing request status is now " + status + ".",
    link: "/dashboard/viewings",
  });
  revalidatePath("/hux/dashboard/viewings");
  revalidatePath("/dashboard/viewings");
}


export async function updateHuxPropertyDetails(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/hux/dashboard/properties");
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) return fail("This account is not registered as a Hux Agent.");

  const id = String(formData.get("listing_id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const campus = String(formData.get("campus") ?? "");
  const neighbourhood = String(formData.get("neighbourhood") ?? "").trim();
  const listingType = String(formData.get("listing_type") ?? "");
  const rentAmount = Number(formData.get("rent_amount"));
  const paymentPeriod = String(formData.get("payment_period") ?? "");
  const spaces = Number(formData.get("spaces"));
  const facilities = String(formData.get("facilities") ?? "").split(",").map((value) => value.trim()).filter(Boolean).slice(0, 20);
  const availableFrom = String(formData.get("available_from") ?? "") || null;

  if (!/^[0-9a-f-]{36}$/i.test(id)) return fail("This property listing is invalid.");
  if (title.length < 5 || title.length > 100 || description.length < 20 || description.length > 3000) return fail("Enter a clear title and a description between 20 and 3,000 characters.");
  if (!["uturu","aba","umuahia"].includes(campus) || neighbourhood.length < 2) return fail("Choose a campus and enter the neighbourhood.");
  if (!["single_room","bed_space","full_lodge","roommate_request"].includes(listingType)) return fail("Choose a valid accommodation type.");
  if (!Number.isFinite(rentAmount) || rentAmount < 1000 || rentAmount > 100000000) return fail("Enter a valid rent amount.");
  if (!["yearly","semester","monthly","one_time"].includes(paymentPeriod)) return fail("Choose a valid payment period.");
  if (!Number.isInteger(spaces) || spaces < 1 || spaces > 100) return fail("Enter between 1 and 100 available spaces.");
  if (availableFrom && !/^\d{4}-\d{2}-\d{2}$/.test(availableFrom)) return fail("Choose a valid availability date.");

  const supabase = await createClient();
  const { data: existing, error: existingError } = await supabase.from("accommodation_listings")
    .select("id,owner_id").eq("id", id).eq("owner_id", user.id).maybeSingle();
  if (existingError || !existing) return fail("This property was not found in your Hux account.");

  const { data: duplicate } = await supabase.from("accommodation_listings")
    .select("id").eq("owner_id", user.id).eq("status", "approved")
    .neq("id", id).ilike("title", title).ilike("neighbourhood", neighbourhood).limit(1).maybeSingle();
  if (duplicate) return fail("A similar active listing already exists. Edit that listing instead of creating another.");

  const { error } = await supabase.from("accommodation_listings").update({
    title, description, campus, neighbourhood, listing_type: listingType,
    rent_amount: rentAmount, payment_period: paymentPeriod, spaces,
    facilities, available_from: availableFrom, updated_at: new Date().toISOString(),
  }).eq("id", id).eq("owner_id", user.id);
  if (error) {
    console.error("[hux] property update failed:", error.message);
    return fail("We could not update this property. Please try again.");
  }

  revalidatePath("/hux/dashboard/properties");
  revalidatePath("/lodges");
  revalidatePath("/lodges/" + id);
  return success("Property details updated. Your availability status and listing history were preserved.");
}
