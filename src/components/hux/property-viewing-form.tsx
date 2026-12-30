"use client";

import { useActionState } from "react";
import { requestPropertyViewing } from "@/app/(site)/hux/actions";
import { initialState } from "@/lib/action-state";
import { TextField, TextAreaField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

export function PropertyViewingForm({ listingId }: { listingId: string }) {
  const [state, action] = useActionState(requestPropertyViewing, initialState);
  return <form action={action} className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4">
    <input type="hidden" name="listing_id" value={listingId} />
    <div><h3 className="font-bold text-stone-950">Request a physical viewing</h3><p className="mt-1 text-xs text-stone-500">The agent will confirm or suggest another time through ABSU Trade.</p></div>
    <FormMessage state={state} />
    <TextField label="Preferred date and time" name="requested_for" type="datetime-local" required error={state.fieldErrors?.requested_for} />
    <TextAreaField label="Note (optional)" name="note" rows={2} placeholder="Any details the agent should know..." />
    <SubmitButton className="w-full" pendingText="Sending request...">Request viewing</SubmitButton>
  </form>;
}
