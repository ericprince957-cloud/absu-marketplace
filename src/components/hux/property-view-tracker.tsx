"use client";

import { useEffect } from "react";

export function PropertyViewTracker({ listingId }: { listingId: string }) {
  useEffect(() => {
    void fetch("/api/hux/listings/" + listingId + "/view", { method: "POST", credentials: "same-origin" }).catch(() => {});
  }, [listingId]);
  return null;
}
