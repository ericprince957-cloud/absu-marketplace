import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try { return new URL(origin).host === host; } catch { return false; }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Invalid listing." }, { status: 400 });

  const cookieName = "hux_view_" + id;
  if (request.cookies.get(cookieName)?.value === "1") {
    return NextResponse.json({ ok: true, tracked: false });
  }

  const supabase = await createClient();
  const { data: listing } = await supabase.from("accommodation_listings")
    .select("id,owner_id").eq("id", id).maybeSingle();
  if (!listing) return NextResponse.json({ ok: false, tracked: false }, { status: 404 });
  const viewer = await getUser();
  if (viewer?.id === listing.owner_id) return NextResponse.json({ ok: true, tracked: false });

  const admin = createAdminClient();
  const { error } = await admin.from("accommodation_listing_views").insert({ listing_id: id });
  if (error) {
    console.error("[hux] listing view tracking failed:", error.message);
    return NextResponse.json({ ok: false, tracked: false }, { status: 500 });
  }

  const response = NextResponse.json({ ok: true, tracked: true });
  response.cookies.set(cookieName, "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 30 * 60,
    path: "/",
  });
  return response;
}
