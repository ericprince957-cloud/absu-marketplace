"use client";

import { useState } from "react";
import type { PaystackBank } from "@/lib/paystack/client";

export function BankDetailsFields({ banks }: { banks: PaystackBank[] }) {
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function verifyAccount() {
    setError("");
    setAccountName("");
    if (!bankCode || !/^\d{10}$/.test(accountNumber)) {
      setError("Choose a bank and enter a valid 10-digit account number.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/paystack/resolve-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bank_code: bankCode, account_number: accountNumber }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.account_name) throw new Error(data.error ?? "We could not verify this bank account.");
      setAccountName(data.account_name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Account verification failed.");
    } finally {
      setBusy(false);
    }
  }

  if (!banks.length) {
    return <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Bank verification is temporarily unavailable. Please try again later; do not submit unverified bank details.</div>;
  }

  return (
    <section className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50 p-4">
      <div><h3 className="font-bold text-stone-950">Payout bank account</h3><p className="mt-1 text-xs leading-5 text-stone-600">Paystack verifies the account and creates your seller subaccount. Your full account number is not stored by ABSU Trade.</p></div>
      <label className="block text-sm font-semibold text-stone-800">Bank
        <select name="bank_code" required value={bankCode} onChange={(event) => { setBankCode(event.target.value); setAccountName(""); }} className="mt-1.5 min-h-12 w-full rounded-xl border border-stone-200 bg-white px-3 font-normal">
          <option value="">Choose your bank</option>
          {banks.filter((bank) => bank.active !== false && bank.currency === "NGN").map((bank) => <option key={bank.code} value={bank.code}>{bank.name}</option>)}
        </select>
      </label>
      <label className="block text-sm font-semibold text-stone-800">10-digit account number
        <input name="account_number" inputMode="numeric" autoComplete="off" maxLength={10} minLength={10} pattern="[0-9]{10}" required value={accountNumber} onChange={(event) => { setAccountNumber(event.target.value.replace(/\D/g, "").slice(0, 10)); setAccountName(""); }} placeholder="0123456789" className="mt-1.5 min-h-12 w-full rounded-xl border border-stone-200 bg-white px-3 font-normal" />
      </label>
      <input type="hidden" name="resolved_account_name" value={accountName} />
      <button type="button" onClick={verifyAccount} disabled={busy || !bankCode || accountNumber.length !== 10} className="min-h-10 rounded-xl border border-brand-300 bg-white px-4 text-sm font-bold text-brand-800 disabled:opacity-50">{busy ? "Verifying..." : "Verify bank account"}</button>
      {accountName ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3"><p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Verified account name</p><p className="mt-1 font-bold text-emerald-950">{accountName}</p></div> : null}
      {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
      <label className="flex items-start gap-2 text-xs leading-5 text-stone-700"><input type="checkbox" name="confirm_bank_details" value="yes" required disabled={!accountName} className="mt-1" /><span>I confirm that this is my correct bank account and that the verified account name is accurate.</span></label>
    </section>
  );
}
