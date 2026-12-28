import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Seller membership fees have been discontinued. Keep this endpoint closed to prevent stale clients charging sellers. */
export async function POST() {
  return NextResponse.json({
    error: "Seller membership fees have been discontinued. Sellers now pay a 10% commission only on successful product sales.",
  }, { status: 410, headers: { "Cache-Control": "no-store" } });
}
