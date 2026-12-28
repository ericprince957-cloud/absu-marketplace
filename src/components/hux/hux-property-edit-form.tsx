"use client";

import { useActionState } from "react";
import { initialState } from "@/lib/action-state";
import { updateHuxPropertyDetails } from "@/app/(site)/hux/actions";

type Listing = {
  id: string; title: string; description: string; campus: string; neighbourhood: string;
  listing_type: string; rent_amount: number; payment_period: string; spaces: number;
  facilities: string[] | null; available_from: string | null;
};

export function HuxPropertyEditForm({ listing }: { listing: Listing }) {
  const [state, action, pending] = useActionState(updateHuxPropertyDetails, initialState);
  return <form action={action} className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
    <input type="hidden" name="listing_id" value={listing.id} />
    <label className="block text-sm font-semibold text-stone-800">Property title<input name="title" required minLength={5} maxLength={100} defaultValue={listing.title} className="mt-1.5 min-h-11 w-full rounded-xl border border-stone-200 px-3 font-normal" /></label>
    <label className="block text-sm font-semibold text-stone-800">Description<textarea name="description" required minLength={20} maxLength={3000} rows={5} defaultValue={listing.description} className="mt-1.5 w-full rounded-xl border border-stone-200 p-3 font-normal" /></label>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block text-sm font-semibold text-stone-800">Campus<select name="campus" defaultValue={listing.campus} className="mt-1.5 min-h-11 w-full rounded-xl border border-stone-200 px-3 font-normal"><option value="uturu">ABSU Uturu</option><option value="aba">ABSU Aba</option><option value="umuahia">Umuahia</option></select></label>
      <label className="block text-sm font-semibold text-stone-800">Neighbourhood<input name="neighbourhood" required minLength={2} maxLength={100} defaultValue={listing.neighbourhood} className="mt-1.5 min-h-11 w-full rounded-xl border border-stone-200 px-3 font-normal" /></label>
      <label className="block text-sm font-semibold text-stone-800">Accommodation type<select name="listing_type" defaultValue={listing.listing_type} className="mt-1.5 min-h-11 w-full rounded-xl border border-stone-200 px-3 font-normal"><option value="single_room">Single room</option><option value="bed_space">Bed space</option><option value="full_lodge">Full lodge</option><option value="roommate_request">Roommate request</option></select></label>
      <label className="block text-sm font-semibold text-stone-800">Rent amount (₦)<input name="rent_amount" type="number" min={1000} max={100000000} required defaultValue={listing.rent_amount} className="mt-1.5 min-h-11 w-full rounded-xl border border-stone-200 px-3 font-normal" /></label>
      <label className="block text-sm font-semibold text-stone-800">Payment period<select name="payment_period" defaultValue={listing.payment_period} className="mt-1.5 min-h-11 w-full rounded-xl border border-stone-200 px-3 font-normal"><option value="yearly">Yearly</option><option value="semester">Per semester</option><option value="monthly">Monthly</option><option value="one_time">One-time</option></select></label>
      <label className="block text-sm font-semibold text-stone-800">Available spaces<input name="spaces" type="number" min={1} max={100} required defaultValue={listing.spaces} className="mt-1.5 min-h-11 w-full rounded-xl border border-stone-200 px-3 font-normal" /></label>
      <label className="block text-sm font-semibold text-stone-800 sm:col-span-2">Facilities (comma separated)<input name="facilities" defaultValue={(listing.facilities ?? []).join(", ")} placeholder="Water, electricity, security, parking" className="mt-1.5 min-h-11 w-full rounded-xl border border-stone-200 px-3 font-normal" /></label>
      <label className="block text-sm font-semibold text-stone-800">Available from<input name="available_from" type="date" defaultValue={listing.available_from ?? ""} className="mt-1.5 min-h-11 w-full rounded-xl border border-stone-200 px-3 font-normal" /></label>
    </div>
    {state.error ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.error}</p> : null}
    {state.message ? <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">{state.message}</p> : null}
    <button disabled={pending} className="h-11 rounded-xl bg-brand-800 px-5 text-sm font-bold text-white disabled:opacity-50">{pending ? "Saving changes..." : "Save property changes"}</button>
  </form>;
}
