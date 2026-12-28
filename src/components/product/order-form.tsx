"use client";

import Link from "next/link";
import { useActionState } from "react";
import { placeOrder } from "@/app/(site)/actions";
import { initialState } from "@/lib/action-state";
import { TextAreaField, TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

export function OrderForm({ productId, maxQuantity }: { productId: string; maxQuantity: number }) {
  const [state, action] = useActionState(placeOrder, initialState);

  return (
    <form action={action} className="space-y-3" noValidate>
      <input type="hidden" name="product_id" value={productId} />
      <FormMessage state={state} />
      <TextField label="Quantity" name="quantity" type="number" min={1} max={maxQuantity} defaultValue={1} required error={state.fieldErrors?.quantity} />
      <TextField label="Delivery / pickup address" name="delivery_address" placeholder="Hostel, room, street, landmark or preferred campus pickup point" required error={state.fieldErrors?.delivery_address} />
      <TextAreaField label="Order note (optional)" name="note" rows={3} placeholder="Product details or delivery instructions..." error={state.fieldErrors?.note} className="min-h-20" />
      {state.ok ? (
        <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
          <p className="text-sm font-semibold text-emerald-900">Your order request is now in ABSU Trade.</p>
          <p className="text-xs leading-5 text-emerald-800">{state.message}</p>
          <Link href="/dashboard/orders" className="inline-block text-sm font-semibold text-brand-700 hover:underline">View and track my order</Link>
        </div>
      ) : (
        <SubmitButton size="lg" className="w-full" pendingText="Sending order...">Send order request</SubmitButton>
      )}
      <p className="text-xs leading-5 text-stone-500">
        Order updates stay inside ABSU Trade. Personal phone numbers, email addresses and WhatsApp contacts are not shared with buyers.
      </p>
    </form>
  );
}
