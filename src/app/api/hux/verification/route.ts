import { NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { getRoles, getUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function normalizePhone(value: string) { return value.replace(/\D/g, "").replace(/^234/, "0"); }
function normalizeEmail(value: string) { return value.trim().toLowerCase(); }

export async function POST(request: Request) {
  const user = await getUser();
  if (!user || !user.email_confirmed_at) return NextResponse.json({ error: "Verify your email and log in first." }, { status: 401 });
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) return NextResponse.json({ error: "This account is not registered as a Hux Agent." }, { status: 403 });

  const form = await request.formData();
  const file = form.get("document");
  if (!(file instanceof File) || file.size < 1) return NextResponse.json({ error: "Choose a verification document." }, { status: 400 });
  if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "The document must be 5 MB or smaller." }, { status: 400 });
  if (!["image/jpeg","image/png","application/pdf"].includes(file.type)) return NextResponse.json({ error: "Upload a JPG, PNG or PDF document." }, { status: 400 });

  const admin = createAdminClient();
  const { data: profile } = await admin.from("hux_agents")
    .select("full_name,phone,email,location")
    .eq("user_id", user.id).maybeSingle();
  if (!profile || String(profile.full_name ?? "").trim().length < 2 ||
      String(profile.phone ?? "").replace(/\D/g, "").length < 10 ||
      String(profile.location ?? "").trim().length < 2) {
    return NextResponse.json({ error: "Complete your full name, phone number and operating location before submitting verification." }, { status: 400 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const documentHash = createHash("sha256").update(bytes).digest("hex");
  const { data: others, error: duplicateLookupError } = await admin.from("hux_agents")
    .select("user_id,phone,email,document_sha256")
    .neq("user_id", user.id).limit(1000);
  if (duplicateLookupError) {
    console.error("[hux] automated duplicate checks failed:", duplicateLookupError.message);
    return NextResponse.json({ error: "Automated checks are temporarily unavailable. Please try again." }, { status: 503 });
  }

  const notes: string[] = [];
  const phone = normalizePhone(String(profile.phone ?? ""));
  const email = normalizeEmail(String(profile.email || user.email || ""));
  if ((others ?? []).some((row) => phone && normalizePhone(String(row.phone ?? "")) === phone)) notes.push("Phone number matches another Hux Agent account.");
  if ((others ?? []).some((row) => email && normalizeEmail(String(row.email ?? "")) === email)) notes.push("Contact email matches another Hux Agent account.");
  if ((others ?? []).some((row) => row.document_sha256 === documentHash)) notes.push("Document file matches a document submitted by another Hux Agent account.");

  const automatedStatus = notes.length ? "flagged" : "passed";
  const extension = file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : "jpg";
  const path = user.id + "/" + randomUUID() + "." + extension;
  const { error: uploadError } = await admin.storage.from("hux-agent-verification").upload(path, bytes, { contentType: file.type, upsert: false });
  if (uploadError) {
    console.error("[hux] verification upload failed:", uploadError.message);
    return NextResponse.json({ error: "We could not upload your document. Please try again." }, { status: 502 });
  }

  const { error: updateError } = await admin.from("hux_agents").update({
    verification_document_path: path,
    verification_status: "reviewing",
    verification_note: null,
    automated_check_status: automatedStatus,
    automated_check_notes: notes,
    document_sha256: documentHash,
    last_automated_check_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }).eq("user_id", user.id);
  if (updateError) {
    console.error("[hux] verification status update failed:", updateError.message);
    return NextResponse.json({ error: "Document uploaded, but we could not submit it for review. Contact support." }, { status: 500 });
  }

  const { data: admins } = await admin.from("user_roles").select("user_id").eq("role", "admin");
  if (admins?.length) {
    await admin.from("notifications").insert(admins.map((row: { user_id: string }) => ({
      user_id: row.user_id,
      title: "Hux Agent verification needs review",
      body: notes.length ? "A Hux Agent submitted documents. Automated checks flagged: " + notes.join(" ") : "A Hux Agent passed automated pre-checks and submitted verification documents.",
      link: "/admin/hux-agents",
    })));
  }

  return NextResponse.json({ ok: true, automated_check_status: automatedStatus, automated_check_notes: notes });
}
