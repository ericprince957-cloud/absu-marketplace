import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SellerApplicationForm } from "@/components/dashboard/seller-application-form";
import { Alert, StatusBadge } from "@/components/ui/feedback";
import { Card, PageHeader } from "@/components/ui/card";
import { getProfile, getRoles, requireUser } from "@/lib/auth";
import { membership } from "@/config/site";
import { getFreeSlotsRemaining } from "@/lib/data/membership";
import { formatNaira } from "@/lib/utils";
import { createClient } from "@/lib/supabase/server";
import type { SellerApplication } from "@/types";

export const metadata: Metadata = { title: "Become a seller" };

export default async function ApplyPage() {
  const user = await requireUser("/seller/apply");
  const roles = await getRoles(user.id);
  if (roles.includes("seller")) redirect("/seller");

  const supabase = await createClient();
  const [{ data }, profile, slots] = await Promise.all([
    supabase.from("seller_applications").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1),
    getProfile(user.id),
    getFreeSlotsRemaining(),
  ]);
  const latest = (data?.[0] ?? null) as SellerApplication | null;

  return (
    <>
      <PageHeader title="Sell to your campus" description="Reach students around ABSU with your products and services." />
      <div className="mb-5 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4"><p className="text-xs font-semibold text-brand-800">Free lifetime spaces left</p><p className="mt-1 font-display text-3xl font-bold text-brand-950">{slots ?? "—"}</p></div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4"><p className="text-xs font-semibold text-stone-600">After free spaces</p><p className="mt-1 font-display text-2xl font-bold text-stone-950">{formatNaira(membership.priceNaira)}<span className="font-sans text-xs font-medium text-stone-500"> / 30 days</span></p></div>
      </div>
      <div className="mb-5 rounded-2xl border border-stone-200 bg-white p-4 text-sm leading-6 text-stone-700"><h2 className="font-bold text-stone-900">How it works</h2><ol className="mt-2 list-inside list-decimal space-y-1"><li>Submit your seller application and verify your details.</li><li>Our team reviews and approves your application.</li><li>Claim your free lifetime spot or pay the membership fee, then publish listings.</li></ol><p className="mt-3 text-xs text-stone-500">Paystack is used only for seller membership after approval. Buyers pay sellers directly in person for marketplace items.</p></div>

      {latest?.status === "pending" ? (
        <Card className="mb-5 space-y-2">
          <div className="flex items-center gap-2"><h2 className="text-lg font-bold">Application under review</h2><StatusBadge status="pending" /></div>
          <p className="text-sm text-stone-600">Your application is waiting for review. You can update your contact and business details below while it is pending.</p>
        </Card>
      ) : latest?.status === "rejected" ? (
        <Alert tone="error" title="Your last application was not approved">{latest.admin_note ? `Reason: ${latest.admin_note}. ` : ""}You can update your details and apply again.</Alert>
      ) : null}
      <Card>
        <SellerApplicationForm defaultPhone={profile?.whatsapp ?? profile?.phone} defaultFullName={profile?.full_name} />
      </Card>
    </>
  );
}
