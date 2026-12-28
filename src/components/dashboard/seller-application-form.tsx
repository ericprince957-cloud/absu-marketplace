"use client";

import { useActionState } from "react";
import { submitSellerApplication } from "@/app/seller/actions";
import { initialState } from "@/lib/action-state";
import { TextAreaField, TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import { BankDetailsFields } from "@/components/seller/bank-details-fields";
import type { PaystackBank } from "@/lib/paystack/client";

export function SellerApplicationForm({
  defaultPhone,
  defaultFullName,
  banks,
}: {
  defaultPhone?: string | null;
  defaultFullName?: string | null;
  banks: PaystackBank[];
}) {
  const [state, action] = useActionState(submitSellerApplication, initialState);
  const fe = state.fieldErrors;

  return (
    <form action={action} className="space-y-4" noValidate>
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-sm leading-6 text-stone-700">
        <strong className="block text-stone-950">Seller application</strong>
        Your application is reviewed by ABSU Trade. Your personal contact details and bank details are not shown to buyers.
      </div>
      <FormMessage state={state} />
      <TextField label="Your full name" name="full_name" defaultValue={defaultFullName ?? ""} required placeholder="Your real name" />
      <TextField label="Shop or business name" name="business_name" required error={fe?.business_name} placeholder="e.g. Chioma's Thrift" />
      <TextAreaField label="What will you sell?" name="description" rows={3} required error={fe?.description} hint="Briefly describe your products or services." />
      <TextField label="Main category (optional)" name="categories_text" error={fe?.categories_text} placeholder="Fashion, food, gadgets, services..." />
      <TextField label="Private contact phone" name="phone" type="tel" defaultValue={defaultPhone ?? ""} required error={fe?.phone} placeholder="08012345678" />
      <TextField label="Pickup area (general location)" name="location" required error={fe?.location} placeholder="Hostel, street or area in Uturu" hint="A general pickup area only; never enter your private home address." />
      <BankDetailsFields banks={banks} />
      <SubmitButton size="lg" pendingText="Submitting application and creating payout account...">Submit seller application</SubmitButton>
    </form>
  );
}
