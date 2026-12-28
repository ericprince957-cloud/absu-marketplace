"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toggleSavedAccommodation } from "@/app/dashboard/actions";

export function SaveAccommodationButton({ listingId, initialSaved, loggedIn }: { listingId: string; initialSaved: boolean; loggedIn: boolean }) {
  const [saved, setSaved] = useState(initialSaved);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const router = useRouter();

  function toggle() {
    setError("");
    if (!loggedIn) {
      router.push("/login?next=" + encodeURIComponent("/lodges/" + listingId));
      return;
    }
    startTransition(async () => {
      const result = await toggleSavedAccommodation(listingId);
      if (!result.ok) {
        setError("Could not update your saved properties. Please try again.");
        return;
      }
      setSaved(result.saved);
      router.refresh();
    });
  }

  return <div className="space-y-1">
    <button type="button" onClick={toggle} disabled={pending} aria-pressed={saved} className="inline-flex h-10 items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 text-sm font-semibold text-stone-800 disabled:opacity-50">
      <Heart className={"size-4 " + (saved ? "fill-rose-500 text-rose-500" : "")} />
      {pending ? "Saving..." : saved ? "Saved" : "Save property"}
    </button>
    {error ? <p role="alert" className="text-xs text-red-700">{error}</p> : null}
  </div>;
}
