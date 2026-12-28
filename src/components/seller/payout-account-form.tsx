"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BankDetailsFields } from "@/components/seller/bank-details-fields";
import type { PaystackBank } from "@/lib/paystack/client";
import { SubmitButton } from "@/components/ui/submit-button";

export function PayoutAccountForm({ banks }: { banks: PaystackBank[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setBusy(true);
    setMessage(null);
    try {
      const form = new FormData(formElement);
      const response = await fetch("/api/seller/payout-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form.entries())),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "We could not save your payout account.");
      setMessage({ ok: true, text: "Payout account created for " + data.account_name + ". Bank: " + data.bank_name + ". Account ending " + data.account_number_last4 + "." });
      formElement.reset();
      router.refresh();
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "Something went wrong." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <BankDetailsFields banks={banks} />
      {message ? <p role="status" className={message.ok ? "rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900" : "rounded-xl bg-red-50 p-3 text-sm text-red-800"}>{message.text}</p> : null}
      <SubmitButton size="lg" className="w-full" pendingText="Creating Paystack subaccount..." disabled={busy}>Save bank details and create payout account</SubmitButton>
    </form>
  );
}
