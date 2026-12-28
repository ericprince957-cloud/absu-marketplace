"use client";

import { useActionState } from "react";
import { submitPropertyEnquiry } from "@/app/(site)/hux/actions";
import { initialState } from "@/lib/action-state";
import { TextAreaField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

export function PropertyEnquiryForm({ listingId }: { listingId: string }) {
  const [state, action] = useActionState(submitPropertyEnquiry, initialState);
  return <form action={action} className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4">
    <input type="hidden" name="listing_id" value={listingId} />
    <div><h3 className="font-bold text-stone-950">Send an enquiry through ABSU Trade</h3><p className="mt-1 text-xs text-stone-500">Your personal contact details are not shared with the agent.</p></div>
    <FormMessage state={state} />
    <TextAreaField label="Your message" name="message" rows={3} required placeholder="I'm interested in this property. Is it still available?" error={state.fieldErrors?.message} />
    <SubmitButton className="w-full" pendingText="Sending enquiry...">Send enquiry</SubmitButton>
  </form>;
}
