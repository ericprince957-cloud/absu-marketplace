"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2, Lock } from "lucide-react";

type PaymentOutcome = "applied" | "duplicate" | "failed" | "abandoned" | "pending" | "rejected" | "error";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function confirmPayment(reference: string, tries = 8): Promise<PaymentOutcome> {
  let outcome: PaymentOutcome = "pending";
  for (let attempt = 0; attempt < tries; attempt++) {
    try {
      const response = await fetch("/api/paystack/verify?reference=" + encodeURIComponent(reference), { cache: "no-store" });
      if (response.ok) {
        const data = await response.json() as { outcome?: PaymentOutcome };
        outcome = data.outcome ?? "pending";
        if (outcome !== "pending" && outcome !== "error") return outcome;
      }
    } catch {
      // Retry transient network errors; never trust the browser callback as proof of payment.
    }
    await wait(2000);
  }
  return outcome;
}

export function OrderForm({ productId, maxQuantity }: { productId: string; maxQuantity: number }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function finish(reference: string) {
    setNotice("Confirming your payment securely...");
    const outcome = await confirmPayment(reference);
    if (outcome === "applied" || outcome === "duplicate") {
      window.location.assign("/dashboard/orders?payment=success");
      return;
    }
    setBusy(false);
    if (outcome === "failed" || outcome === "abandoned") {
      setNotice("");
      setError("Payment was not completed. If your bank account was debited, do not pay again; contact support with reference " + reference + ".");
    } else if (outcome === "rejected") {
      setNotice("");
      setError("Your payment needs a manual review. Do not pay again. Contact ABSU Trade support with reference " + reference + ".");
    } else {
      setNotice("We are still confirming this payment. If your bank charged you, do not pay again. Your order will update automatically. Reference: " + reference);
    }
  }

  async function checkout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/checkout/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json().catch(() => ({})) as { access_code?: string; reference?: string; error?: string };
      if (!response.ok || !data.access_code || !data.reference) throw new Error(data.error ?? "We could not start checkout.");
      const { default: PaystackPop } = await import("@paystack/inline-js");
      new PaystackPop().resumeTransaction(data.access_code, {
        onSuccess: () => void finish(data.reference!),
        onCancel: () => {
          void confirmPayment(data.reference!, 1).then((outcome) => {
            if (outcome === "applied" || outcome === "duplicate") void finish(data.reference!);
            else {
              setBusy(false);
              setNotice("Checkout was closed. If you completed a bank transfer, wait while we confirm it before trying again.");
            }
          });
        },
        onError: (paymentError) => {
          setBusy(false);
          setError(paymentError.message || "The secure payment window could not open. Please try again.");
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={checkout} className="space-y-3">
      <input type="hidden" name="product_id" value={productId} />
      <label className="block text-sm font-semibold text-stone-800">Quantity
        <input name="quantity" type="number" min={1} max={maxQuantity} defaultValue={1} required className="mt-1.5 min-h-12 w-full rounded-xl border border-stone-200 bg-stone-100 px-3 font-normal text-stone-950 placeholder:text-stone-500 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-400/20" />
      </label>
      <label className="block text-sm font-semibold text-stone-800">Delivery / pickup address
        <input name="delivery_address" minLength={5} maxLength={250} required placeholder="Hostel, room, street, landmark or campus pickup point" className="mt-1.5 min-h-11 w-full rounded-xl border border-stone-200 px-3 font-normal" />
      </label>
      <label className="block text-sm font-semibold text-stone-800">Order note (optional)
        <textarea name="note" maxLength={300} rows={3} placeholder="Product details or delivery instructions..." className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-100 p-3 font-normal text-stone-950 placeholder:text-stone-500 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-400/20" />
      </label>
      {error ? <p role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p> : null}
      {notice ? <p role="status" className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-sm text-amber-200">{notice}</p> : null}
      <button type="submit" disabled={busy} className="cyber-button inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-bold disabled:cursor-not-allowed disabled:opacity-50">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />}
        {busy ? "Processing secure checkout..." : "Pay securely with Paystack"}
      </button>
      <p className="text-xs leading-5 text-stone-500">Paystack opens securely over this page, so you stay on ABSU Trade. Seller contact details remain private; order updates stay inside ABSU Trade.</p>
      <p className="text-xs text-stone-500">Already placed an order? <Link href="/dashboard/orders" className="font-semibold text-brand-700 underline">Track your orders</Link></p>
    </form>
  );
}
