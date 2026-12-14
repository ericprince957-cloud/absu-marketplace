"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";

type ShareListingButtonProps = {
  title: string;
  description?: string;
  className?: string;
};

export function ShareListingButton({ title, description, className = "" }: ShareListingButtonProps) {
  const [copied, setCopied] = useState(false);

  async function shareListing() {
    const url = window.location.href;
    const shareData = {
      title: `${title} | ABSU Trade`,
      text: description ? `${title} — ${description}` : `Check out ${title} on ABSU Trade.`,
      url,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this listing link:", url);
    }
  }

  return (
    <button
      type="button"
      onClick={shareListing}
      aria-label={copied ? "Listing link copied" : "Share this listing"}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-stone-200 bg-white px-4 text-sm font-semibold text-stone-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${className}`}
    >
      {copied ? <Check className="size-4" aria-hidden /> : <Share2 className="size-4" aria-hidden />}
      {copied ? "Link copied" : "Share"}
    </button>
  );
}
