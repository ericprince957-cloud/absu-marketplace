"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock } from "lucide-react";

export function HuxSubscriptionButton({ label = "Pay ₦1,500 and activate Hux" }: { label?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/hux/subscription/initialize", { method: "POST", headers: { "Content-Type": "application/json" } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.authorization_url) throw new Error(data.error ?? "We could not start your subscription.");
      window.location.assign(data.authorization_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <button type="button" onClick={start} disabled={busy} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-800 px-5 text-sm font-bold text-white disabled:opacity-50">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />}
        {busy ? "Opening Paystack..." : label}
      </button>
      {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
      <p className="text-xs text-stone-500">Secure payment by Paystack. Your 30-day subscription starts after Paystack confirms payment.</p>
    </div>
  );
}
