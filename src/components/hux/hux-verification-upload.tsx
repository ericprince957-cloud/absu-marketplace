"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, Loader2 } from "lucide-react";

export function HuxVerificationUpload({ hasDocument }: { hasDocument: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = form.querySelector<HTMLInputElement>('input[name="document"]')?.files?.[0];
    if (!file) { setMessage("Choose an identity or business verification document."); return; }
    setBusy(true);
    setMessage("");
    try {
      const body = new FormData(form);
      const response = await fetch("/api/hux/verification", { method: "POST", body });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "We could not upload your document.");
      setMessage(data.automated_check_status === "flagged" ? "Submitted. Automated checks flagged details for the admin to review manually." : "Automated pre-check passed. Your application is now waiting for admin review.");
      form.reset();
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5">
      <div><h3 className="font-bold text-stone-950">Identity / business verification</h3><p className="mt-1 text-xs leading-5 text-stone-600">Upload a clear document for admin review. PDF, JPG or PNG up to 5 MB. It is private and never shown on your public profile.</p></div>
      <input name="document" type="file" accept="image/jpeg,image/png,application/pdf" required className="block w-full text-sm text-stone-700 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:font-semibold file:text-brand-800" />
      <button type="submit" disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-800 px-5 text-sm font-bold text-white disabled:opacity-50">{busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}{busy ? "Uploading..." : hasDocument ? "Replace verification document" : "Submit verification document"}</button>
      {message ? <p role="status" className="text-sm text-stone-700">{message}</p> : null}
    </form>
  );
}
