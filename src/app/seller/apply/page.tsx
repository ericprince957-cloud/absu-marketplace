import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SellerApplicationForm } from "@/components/dashboard/seller-application-form";
import { Alert, StatusBadge } from "@/components/ui/feedback";
import { Card, PageHeader } from "@/components/ui/card";
import { getProfile, getRoles, requireUser } from "@/lib/auth";
import { listNigerianBanks } from "@/lib/paystack/client";
import { createClient } from "@/lib/supabase/server";
import type { SellerApplication } from "@/types";

export const metadata: Metadata = { title: "Become a seller" };

export default async function ApplyPage() {
  const user = await requireUser("/seller/apply");
  const roles = await getRoles(user.id);
  if (roles.includes("seller")) redirect("/seller");

  const supabase = await createClient();
  const [{ data }, profile, banks] = await Promise.all([
    supabase.from("seller_applications").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1),
    getProfile(user.id),
    listNigerianBanks().catch(() => []),
  ]);
  const latest = (data?.[0] ?? null) as SellerApplication | null;

  return (
    <>
      <PageHeader title="Become an ABSU Trade seller" description="Apply once, connect your payout bank account, and start selling after approval." />
      <section className="mb-5 rounded-2xl border border-brand-200 bg-brand-50 p-5">
        <h2 className="font-bold text-brand-950">No seller membership fee</h2>
        <p className="mt-2 text-sm leading-6 text-brand-900">ABSU Trade earns 10% commission on successful product sales. You keep 90% of the product subtotal. Delivery charges are excluded, and Paystack transaction fees are paid from ABSU Trade&apos;s 10% share.</p>
        <p className="mt-2 text-xs text-brand-800">Your bank account is verified through Paystack. We store the verified account name, bank, last four digits and subaccount reference—not your full account number.</p>
      </section>

      {latest?.status === "pending" ? (
        <Card className="mb-5 space-y-2">
          <div className="flex items-center gap-2"><h2 className="text-lg font-bold">Application under review</h2><StatusBadge status="pending" /></div>
          <p className="text-sm text-stone-600">Your application is waiting for review. If your payout setup is incomplete, submit the form again with verified bank details.</p>
        </Card>
      ) : latest?.status === "rejected" ? (
        <Alert tone="error" title="Your last application was not approved">{latest.admin_note ? "Reason: " + latest.admin_note + ". " : ""}Update your details and apply again.</Alert>
      ) : null}
      <Card>
        <SellerApplicationForm defaultPhone={profile?.phone ?? profile?.whatsapp} defaultFullName={profile?.full_name} banks={banks} />
      </Card>
    </>
  );
}
