"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, Loader2, Lock } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { formatNaira } from "@/lib/utils";
import { membership } from "@/config/site";

type Outcome = "applied" | "duplicate" | "failed" | "abandoned" | "pending" | "rejected" | "error";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Ask OUR server (which asks Paystack) if the payment is done. Retries while the bank is still confirming. */
async function confirm(reference: string, tries = 6): Promise<Outcome> {
  let last: Outcome = "pending";
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(`/api/paystack/verify?reference=${encodeURIComponent(reference)}`, { cache: "no-store" });
      if (res.ok) {
        last = ((await res.json()) as { outcome: Outcome }).outcome;
        if (last !== "pending" && last !== "error") return last;
      }
    } catch {
      /* network blip: try again */
    }
    await wait(2000);
  }
  return last;
}

/**
 * In-page checkout. Our server creates the payment and returns a one-time access code;
 * Paystack's secure window opens ON TOP of this page, so nobody leaves the site.
 * The price is never sent from here, so it cannot be tampered with.
 */
export function PayButton({ label }: { label?: string }) {
  const router = useRouter();
  const [phase, setPhase] = useState<"idle" | "opening" | "confirming" | "done">("idle");
  const [message, setMessage] = useState<{ tone: "error" | "info" | "warning"; text: string } | null>(null);

  async function finish(reference: string) {
    setPhase("confirming");
    setMessage(null);
    const outcome = await confirm(reference);
    if (outcome === "applied" || outcome === "duplicate") {
      setPhase("done");
      router.replace("/dashboard/membership?payment=success");
      router.refresh();
      return;
    }
    setPhase("idle");
    if (outcome === "failed") setMessage({ tone: "error", text: "The payment did not go through and you were not charged. Please try again." });
    else if (outcome === "rejected") setMessage({ tone: "warning", text: "We received a payment that did not match our records. Contact support with reference " + reference + "." });
    else setMessage({ tone: "warning", text: "We are still confirming your payment. If your bank charged you, access is applied automatically within a few minutes. Do not pay twice. Reference: " + reference });
  }

  async function startPayment() {
    setPhase("opening");
    setMessage(null);
    try {
      const res = await fetch("/api/paystack/initialize", { method: "POST", headers: { "Content-Type": "application/json" } });
      const data = (await res.json().catch(() => ({}))) as { access_code?: string; reference?: string; error?: string };
      if (!res.ok || !data.access_code || !data.reference) {
        setMessage({ tone: "error", text: data.error ?? "Could not start payment. Please try again." });
        setPhase("idle");
        return;
      }
      const reference = data.reference;
      const { default: PaystackPop } = await import("@paystack/inline-js");
      new PaystackPop().resumeTransaction(data.access_code, {
        onSuccess: () => void finish(reference),
        onCancel: () => {
          // The window was closed. Check once in case the bank had already charged.
          void confirm(reference, 1).then((o) => {
            if (o === "applied" || o === "duplicate") void finish(reference);
            else {
              setPhase("idle");
              setMessage({ tone: "info", text: "Checkout closed. No money was taken." });
            }
          });
        },
        onError: (err) => {
          setPhase("idle");
          setMessage({ tone: "error", text: err.message || "The payment window could not open. Check your connection and try again." });
        },
      });
    } catch {
      setMessage({ tone: "error", text: "Network problem. Check your connection and try again." });
      setPhase("idle");
    }
  }

  const busy = phase !== "idle";
  return (
    <div className="space-y-3">
      {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}
      <button type="button" onClick={startPayment} disabled={busy} className={buttonStyles({ size: "lg", className: "w-full sm:w-auto" })}>
        {phase === "done" ? <CheckCircle2 className="size-4" aria-hidden /> : busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Lock className="size-4" aria-hidden />}
        {phase === "opening" ? "Opening secure checkout..." : phase === "confirming" ? "Confirming your payment..." : phase === "done" ? "Payment confirmed" : (label ?? `Pay ${formatNaira(membership.priceNaira)}`)}
      </button>
      <p className="text-xs text-stone-500">You stay on ABSU Trade. Payment is secured by Paystack; we never see or store your card details.</p>
    </div>
  );
}
