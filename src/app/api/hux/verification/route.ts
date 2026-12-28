import { NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { getRoles, getUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const user = await getUser();
  if (!user || !user.email_confirmed_at) return NextResponse.json({ error: "Verify your email and log in first." }, { status: 401 });
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) return NextResponse.json({ error: "This account is not registered as a Hux Agent." }, { status: 403 });

  const form = await request.formData();
  const file = form.get("document");
  if (!(file instanceof File) || file.size < 1) return NextResponse.json({ error: "Choose a verification document." }, { status: 400 });
  if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "The document must be 5 MB or smaller." }, { status: 400 });
  if (!["image/jpeg","image/png","application/pdf"].includes(file.type)) return NextResponse.json({ error: "Upload a JPG, PNG or PDF document." }, { status: 400 });

  const extension = file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : "jpg";
  const path = user.id + "/" + randomUUID() + "." + extension;
  const admin = createAdminClient();
  const { error: uploadError } = await admin.storage.from("hux-agent-verification").upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) {
    console.error("[hux] verification upload failed:", uploadError.message);
    return NextResponse.json({ error: "We could not upload your document. Please try again." }, { status: 502 });
  }

  const { error: updateError } = await admin.from("hux_agents").update({
    verification_document_path: path,
    verification_status: "reviewing",
    verification_note: null,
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
      body: "A new Hux Agent has submitted verification documents.",
      link: "/admin/hux-agents",
    })));
  }

  return NextResponse.json({ ok: true });
}
