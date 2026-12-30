import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  createPaystackSubaccount,
  deactivatePaystackSubaccount,
  listNigerianBanks,
  resolveAccountNumber,
} from "@/lib/paystack/client";

function normalizeName(value: string) {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export async function ensureSellerSubaccount(input: {
  userId: string;
  businessName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  bankCode: string;
  accountNumber: string;
  expectedAccountName: string;
}) {
  if (!/^\d{10}$/.test(input.accountNumber)) throw new Error("Enter a valid 10-digit bank account number.");
  if (!input.bankCode.trim()) throw new Error("Choose a bank.");
  if (!input.expectedAccountName.trim()) throw new Error("Verify the account name before continuing.");

  const admin = createAdminClient();
  const { data: existing, error: existingError } = await admin
    .from("seller_payout_accounts")
    .select("user_id,bank_code,bank_name,account_name,account_number_last4,paystack_subaccount_code,status")
    .eq("user_id", input.userId)
    .maybeSingle();
  if (existingError) throw new Error("We could not check your saved payout account. Please try again.");
  if (existing?.status === "active") {
    if (existing.bank_code === input.bankCode && existing.account_number_last4 === input.accountNumber.slice(-4)) return existing;
    throw new Error("A payout account is already connected. Contact ABSU Trade support to change it safely.");
  }

  const banks = await listNigerianBanks();
  const bank = banks.find((item) => item.code === input.bankCode && item.active !== false);
  if (!bank) throw new Error("Choose an active Nigerian bank from the list.");

  const resolved = await resolveAccountNumber(input.accountNumber, input.bankCode);
  if (normalizeName(resolved.account_name) !== normalizeName(input.expectedAccountName)) {
    throw new Error("The verified account name changed. Verify your bank details again.");
  }

  const subaccount = await createPaystackSubaccount({
    businessName: input.businessName.slice(0, 100),
    bankCode: input.bankCode,
    accountNumber: input.accountNumber,
    primaryContactName: input.contactName,
    primaryContactEmail: input.contactEmail,
    primaryContactPhone: input.contactPhone,
  });

  const row = {
    user_id: input.userId,
    bank_code: input.bankCode,
    bank_name: bank.name,
    account_name: resolved.account_name,
    account_number_last4: input.accountNumber.slice(-4),
    paystack_subaccount_code: subaccount.subaccount_code,
    status: "active",
    verified_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  const { error: saveError } = await admin.from("seller_payout_accounts").upsert(row, { onConflict: "user_id" });
  if (saveError) {
    // Avoid leaving an untracked active Paystack subaccount if the database write fails.
    try { await deactivatePaystackSubaccount(subaccount.subaccount_code); } catch (deactivateError) {
      console.error("[payout] failed to deactivate unrecorded subaccount:", deactivateError instanceof Error ? deactivateError.message : "unknown");
    }
    console.error("[payout] could not save seller payout account:", saveError.message);
    throw new Error("Paystack created the payout account, but ABSU Trade could not save its reference. Contact support before retrying.");
  }
  return row;
}
