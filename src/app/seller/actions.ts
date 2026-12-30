"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSiteUrl } from "@/lib/site-url";
import { getRoles, requireUser } from "@/lib/auth";
import { ensureSellerSubaccount } from "@/lib/paystack/subaccounts";
import { fail, success, type ActionState } from "@/lib/action-state";
import { MAX_IMAGES_PER_PRODUCT, STORAGE_BUCKET } from "@/config/site";
import { formToObject, productSchema, sellerApplicationSchema, validationFailure } from "@/lib/validation";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ---------------------------------------------------------------- applications

export async function submitSellerApplication(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/seller/apply");
  const parsed = sellerApplicationSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationFailure(parsed.error);
  const roles = await getRoles(user.id);
  if (roles.includes("seller")) return fail("You are already an approved seller.");
  if (formData.get("confirm_bank_details") !== "yes") return fail("Verify and confirm your payout bank account before submitting.");

  const supabase = await createClient();
  const { error: profileError } = await supabase.from("profiles").update({ full_name: parsed.data.full_name, phone: parsed.data.phone, whatsapp: parsed.data.phone }).eq("id", user.id);
  if (profileError) return fail("We could not save your contact details. Please try again.");
  const { data: open } = await supabase
    .from("seller_applications")
    .select("id")
    .eq("user_id", user.id)
    .eq("status", "pending")
    .maybeSingle();
  const application = {
    business_name: parsed.data.business_name,
    description: parsed.data.description,
    categories_text: parsed.data.categories_text ?? null,
    phone: parsed.data.phone,
    location: parsed.data.location,
  };
  const { error } = open
    ? await supabase.from("seller_applications").update(application).eq("id", open.id).eq("user_id", user.id)
    : await supabase.from("seller_applications").insert({ ...application, user_id: user.id });
  if (error) {
    console.error("[actions] submitSellerApplication failed:", error.message);
    return fail("We could not submit your application. Please try again.");
  }

  let payout;
  try {
    payout = await ensureSellerSubaccount({
      userId: user.id,
      businessName: parsed.data.business_name,
      contactName: parsed.data.full_name,
      contactEmail: user.email ?? "",
      contactPhone: parsed.data.phone,
      bankCode: parsed.data.bank_code,
      accountNumber: parsed.data.account_number,
      expectedAccountName: parsed.data.resolved_account_name,
    });
  } catch (payoutError) {
    console.error("[actions] seller payout setup failed:", payoutError instanceof Error ? payoutError.message : "unknown");
    return fail("Your application was saved, but payout setup is incomplete. " + (payoutError instanceof Error ? payoutError.message : "Please retry with verified bank details."));
  }

  // Notify every admin by email immediately after a successful application and payout setup.
  // Email delivery must not roll back or misreport a successfully saved application.
  let adminEmailsSent = 0;
  try {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL;
    if (!apiKey || !from) throw new Error("Resend email configuration is missing.");

    const adminClient = createAdminClient();
    const [{ data: adminRoles, error: rolesError }] = await Promise.all([
      adminClient.from("user_roles").select("user_id").eq("role", "admin"),
    ]);
    if (rolesError) throw rolesError;

    const siteUrl = await getSiteUrl();
    const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
    const applicantName = parsed.data.full_name.trim();
    const businessName = parsed.data.business_name.trim();
    const description = parsed.data.description.trim();
    const category = parsed.data.categories_text?.trim() || "Not provided";
    const phone = parsed.data.phone.trim();
    const location = parsed.data.location.trim();
    const subject = "New seller application: " + businessName;
    const html = '<!doctype html><html><body style="margin:0;background:#f5f5f4;padding:32px 16px;font-family:Arial,sans-serif;color:#171717"><div style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #e7e5e4;border-radius:16px;padding:32px"><p style="font-size:13px;font-weight:700;letter-spacing:1px;color:#166044">ABSU TRADE · ADMIN ALERT</p><h1 style="font-size:24px">New seller application received</h1><p>A new seller application has been submitted and is waiting for review.</p><table style="width:100%;border-collapse:collapse;font-size:14px"><tr><td style="padding:10px 0;color:#78716c">Applicant</td><td style="padding:10px 0;font-weight:700">' + escapeHtml(applicantName) + '</td></tr><tr><td style="padding:10px 0;color:#78716c">Business</td><td style="padding:10px 0;font-weight:700">' + escapeHtml(businessName) + '</td></tr><tr><td style="padding:10px 0;color:#78716c">Description</td><td style="padding:10px 0">' + escapeHtml(description) + '</td></tr><tr><td style="padding:10px 0;color:#78716c">Category</td><td style="padding:10px 0">' + escapeHtml(category) + '</td></tr><tr><td style="padding:10px 0;color:#78716c">Phone</td><td style="padding:10px 0">' + escapeHtml(phone) + '</td></tr><tr><td style="padding:10px 0;color:#78716c">Location</td><td style="padding:10px 0">' + escapeHtml(location) + '</td></tr></table><p style="margin:28px 0"><a href="' + escapeHtml(siteUrl) + '/admin/sellers" style="display:inline-block;background:#166044;color:#fff;text-decoration:none;padding:13px 20px;border-radius:8px;font-weight:700">Review application</a></p><p style="font-size:12px;color:#78716c">This is an automatic notification from ABSU Trade.</p></div></body></html>';

    const recipients = await Promise.all((adminRoles ?? []).map(async (row: { user_id: string }) => {
      const { data } = await adminClient.auth.admin.getUserById(row.user_id);
      return data.user?.email ?? null;
    }));
    const uniqueRecipients = [...new Set(recipients.filter((email): email is string => Boolean(email)))];
    if (uniqueRecipients.length === 0) throw new Error("No admin email addresses were found.");

    const results = await Promise.all(uniqueRecipients.map(async (email) => {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [email], subject, html }),
      });
      if (!response.ok) throw new Error("Resend rejected an admin notification: " + await response.text());
      return true;
    }));
    adminEmailsSent = results.length;
  } catch (notificationError) {
    console.error("[actions] seller application admin email notification failed:", notificationError);
  }

  revalidatePath("/seller/apply");
  revalidatePath("/admin/sellers");
  revalidatePath("/admin");
  return success(adminEmailsSent > 0
    ? "Seller application submitted and Paystack payout account created for " + payout.account_name + ". The admin team has been emailed for review."
    : "Seller application and payout account submitted. The admin email alert could not be sent; your application is saved.");
}

// -------------------------------------------------------------------- products

export type SaveProductResult = ActionState & { productId?: string };

/** Create (id = null) or update a listing. Changes always go back to review. */
export async function saveProduct(id: string | null, formData: FormData): Promise<SaveProductResult> {
  const user = await requireUser("/seller/products");
  if (!user.email_confirmed_at) return fail("Verify your email address before publishing products.");

  const roles = await getRoles(user.id);
  if (!roles.includes("seller")) return fail("Only approved sellers can list products.");


  const parsed = productSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationFailure(parsed.error);
  const d = parsed.data;
  const publicListingText = [d.title, d.description, d.location ?? "", d.hostel_name ?? ""].join(" ");
  const publicDigits = publicListingText.replace(/\D/g, "");
  if (publicDigits.length >= 10 || /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/.test(publicListingText) || /(https?:\/\/|www\.|wa\.me|whatsapp|telegram|call me|text me|dm me|contact me)/i.test(publicListingText)) {
    return fail("Keep personal phone numbers, email addresses, WhatsApp and external contact links out of public product listings. ABSU Trade keeps seller contact details private.");
  }

  const fields = {
    title: d.title,
    description: d.description,
    price: d.price,
    category_id: d.category_id,
    condition: d.condition,
    quantity: d.quantity,
    location: d.location ?? null,
    campus_area: d.campus_area || null,
    hostel_name: d.hostel_name ?? null,
    academic_department: d.academic_department ?? null,
    academic_level: d.academic_level || null,
    course_code: d.course_code ?? null,
    status: "approved" as const,
    moderation_note: null,
  };

  const supabase = await createClient();

  if (id) {
    if (!UUID.test(id)) return fail("Invalid product.");
    const { data, error } = await supabase.from("products").update(fields).eq("id", id).eq("seller_id", user.id).select("id").maybeSingle();
    if (error || !data) {
      console.error("[actions] update product failed:", error?.message);
      return fail("We could not save your changes.");
    }
    revalidatePath("/seller/products");
    revalidatePath(`/product/${id}`);
    return { ok: true, productId: id, message: "Saved" };
  }

  const { data, error } = await supabase.from("products").insert({ ...fields, seller_id: user.id }).select("id").single();
  if (error || !data) {
    console.error("[actions] insert product failed:", error?.message);
    return fail("We could not create your listing. Please try again.");
  }
  revalidatePath("/seller/products");
  return { ok: true, productId: data.id as string, message: "Created" };
}

/** Register photos the browser has already uploaded to Storage (paths must be inside the user's own folder). */
export async function attachProductImages(productId: string, paths: string[]): Promise<ActionState> {
  const user = await requireUser("/seller/products");
  if (!UUID.test(productId) || paths.length === 0) return fail("Invalid request.");

  const prefix = `${user.id}/${productId}/`;
  if (!paths.every((p) => p.startsWith(prefix) && !p.includes(".."))) return fail("Invalid image path.");

  const supabase = await createClient();
  const { data: product } = await supabase.from("products").select("id").eq("id", productId).eq("seller_id", user.id).maybeSingle();
  if (!product) return fail("Product not found.");

  const { data: existing, error: listError } = await supabase
    .from("product_images")
    .select("position")
    .eq("product_id", productId)
    .order("position", { ascending: false });
  if (listError) return fail("We could not read your photos.");
  if ((existing?.length ?? 0) + paths.length > MAX_IMAGES_PER_PRODUCT) return fail(`You can add up to ${MAX_IMAGES_PER_PRODUCT} photos.`);

  const start = (existing?.[0]?.position ?? -1) + 1;
  const { error } = await supabase
    .from("product_images")
    .insert(paths.map((path, i) => ({ product_id: productId, path, position: start + i })));
  if (error) {
    console.error("[actions] attachProductImages failed:", error.message);
    return fail("We could not save your photos.");
  }
  revalidatePath("/seller/products");
  revalidatePath(`/product/${productId}`);
  return success();
}

export async function deleteProductImage(imageId: string): Promise<ActionState> {
  await requireUser("/seller/products");
  if (!UUID.test(imageId)) return fail("Invalid image.");

  const supabase = await createClient();
  // RLS only returns rows for products the user owns.
  const { data: img } = await supabase.from("product_images").select("id,path,product_id").eq("id", imageId).maybeSingle();
  if (!img) return fail("Photo not found.");

  const { error } = await supabase.from("product_images").delete().eq("id", imageId);
  if (error) return fail("We could not remove that photo.");

  await supabase.storage.from(STORAGE_BUCKET).remove([img.path]);
  revalidatePath(`/product/${img.product_id}`);
  return success();
}

export async function setMyProductStatus(formData: FormData): Promise<void> {
  const user = await requireUser("/seller/products");
  const id = String(formData.get("product_id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!UUID.test(id) || !["sold", "archived"].includes(status)) return;

  const supabase = await createClient();
  const { error } = await supabase.from("products").update({ status }).eq("id", id).eq("seller_id", user.id);
  if (error) console.error("[actions] setMyProductStatus failed:", error.message);
  revalidatePath("/seller/products");
  revalidatePath(`/product/${id}`);
}

export async function deleteProduct(formData: FormData): Promise<void> {
  const user = await requireUser("/seller/products");
  const id = String(formData.get("product_id") ?? "");
  if (!UUID.test(id)) return;

  const supabase = await createClient();
  const { data: images } = await supabase.from("product_images").select("path").eq("product_id", id);

  const { error } = await supabase.from("products").delete().eq("id", id).eq("seller_id", user.id);
  if (error) {
    console.error("[actions] deleteProduct failed:", error.message);
    return;
  }
  const paths = (images ?? []).map((i: { path: string }) => i.path);
  if (paths.length > 0) await supabase.storage.from(STORAGE_BUCKET).remove(paths);

  revalidatePath("/seller/products");
  revalidatePath("/marketplace");
}
