import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card, PageHeader } from "@/components/ui/card";
import { getRoles, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { listNigerianBanks } from "@/lib/paystack/client";
import { PayoutAccountForm } from "@/components/seller/payout-account-form";

export const metadata: Metadata = { title: "Payout account", robots: { index: false } };

export default async function SellerPayoutSettingsPage() {
  const user = await requireUser("/seller/settings/payouts");
  const roles = await getRoles(user.id);
  if (!roles.includes("seller")) redirect("/seller/apply");
  const supabase = await createClient();
  const [{ data: payout }, banks] = await Promise.all([
    supabase.from("seller_payout_accounts").select("bank_name,account_name,account_number_last4,status,verified_at").eq("user_id", user.id).maybeSingle(),
    listNigerianBanks().catch(() => []),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader title="Payout account" description="Manage the bank account Paystack uses to settle your 90% seller share." />
      {payout ? (
        <Card className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Connected payout account</p>
          <h2 className="text-xl font-bold text-stone-950">{payout.account_name}</h2>
          <p className="text-sm text-stone-600">{payout.bank_name} · Account ending {payout.account_number_last4}</p>
          <p className="text-xs text-stone-500">Status: {payout.status} · Verified {new Date(payout.verified_at).toLocaleDateString("en-NG")}</p>
          <p className="rounded-xl bg-stone-50 p-3 text-sm text-stone-600">For security, bank account changes are handled by ABSU Trade support. Your full account number is not stored in the marketplace database.</p>
        </Card>
      ) : (
        <Card><PayoutAccountForm banks={banks} /></Card>
      )}
    </div>
  );
}
