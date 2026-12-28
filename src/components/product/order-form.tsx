"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2, Lock } from "lucide-react";

export function OrderForm({ productId, maxQuantity }: { productId: string; maxQuantity: number }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function checkout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/checkout/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.authorization_url) throw new Error(data.error ?? "We could not start checkout.");
      window.location.assign(data.authorization_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={checkout} className="space-y-3">
      <input type="hidden" name="product_id" value={productId} />
      <label className="block text-sm font-semibold text-stone-800">Quantity
        <input name="quantity" type="number" min={1} max={maxQuantity} defaultValue={1} required className="mt-1.5 min-h-11 w-full rounded-xl border border-stone-200 px-3 font-normal" />
      </label>
      <label className="block text-sm font-semibold text-stone-800">Delivery / pickup address
        <input name="delivery_address" minLength={5} maxLength={250} required placeholder="Hostel, room, street, landmark or campus pickup point" className="mt-1.5 min-h-11 w-full rounded-xl border border-stone-200 px-3 font-normal" />
      </label>
      <label className="block text-sm font-semibold text-stone-800">Order note (optional)
        <textarea name="note" maxLength={300} rows={3} placeholder="Product details or delivery instructions..." className="mt-1.5 w-full rounded-xl border border-stone-200 p-3 font-normal" />
      </label>
      {error ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p> : null}
      <button type="submit" disabled={busy} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-800 px-5 text-base font-bold text-white disabled:opacity-50">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />}
        {busy ? "Opening secure checkout..." : "Pay securely with Paystack"}
      </button>
      <p className="text-xs leading-5 text-stone-500">Payment is processed by Paystack. Seller contact details remain private; order updates stay inside ABSU Trade.</p>
      <p className="text-xs text-stone-500">Already placed an order? <Link href="/dashboard/orders" className="font-semibold text-brand-700 underline">Track your orders</Link></p>
    </form>
  );
}
