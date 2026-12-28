import { NextResponse, type NextRequest } from "next/server";
import { getUser } from "@/lib/auth";
import { isHuxReference } from "@/lib/paystack/reference";
import { processHuxSubscriptionPayment } from "@/lib/paystack/process-hux";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  const reference = request.nextUrl.searchParams.get("reference");
  if (!isHuxReference(reference)) return NextResponse.json({ error: "Invalid Hux payment reference." }, { status: 400 });
  const outcome = await processHuxSubscriptionPayment(reference, user.id);
  return NextResponse.json({ outcome }, { headers: { "Cache-Control": "no-store" } });
}
