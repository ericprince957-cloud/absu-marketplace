import Link from "next/link";
import { createAccommodationListing } from "@/app/(site)/accommodation/actions";
import { PageHeader } from "@/components/ui/card";
import { Alert } from "@/components/ui/feedback";
import { getRoles, getUser } from "@/lib/auth";

export default async function NewAccommodationPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const params=await searchParams;const user=await getUser();const roles=user?await getRoles(user.id):[];const isAgent=roles.includes("seller");
 const error=params.error==="invalid"?"Check the form fields and try again.":params.error==="agent"?"Agents must first complete ABSU Trade seller verification.":params.error==="save"?"We could not submit your listing. Please try again.":null;
 return <div className="mx-auto max-w-3xl space-y-5">
  <PageHeader title="Post accommodation" description="Share a room, lodge, apartment or roommate opportunity with the ABSU community."/>
  {params.submitted?<Alert tone="success" title="Listing submitted">Your accommodation listing is awaiting ABSU Trade review. It will appear publicly after approval.</Alert>:null}
  {error?<Alert tone="error">{error}</Alert>:null}
  {!user?<Alert tone="info">Please <Link className="font-semibold underline" href="/login?next=%2Faccommodation%2Fnew">log in</Link> to post accommodation.</Alert>:<form action={createAccommodationListing} className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
   <div className="grid gap-4 sm:grid-cols-2">
    <label className="text-sm font-medium text-stone-700 sm:col-span-2">Listing title<input name="title" required minLength={8} maxLength={120} placeholder="e.g. Spacious self-contained room near ABSU gate" className="mt-1 h-11 w-full rounded-xl border border-stone-300 px-3"/></label>
    <label className="text-sm font-medium text-stone-700">Advertiser type<select name="advertiser_type" defaultValue="owner" className="mt-1 h-11 w-full rounded-xl border border-stone-300 bg-white px-3"><option value="owner">Property owner / direct landlord</option><option value="agent" disabled={!isAgent}>Agent {isAgent?"(seller verified)":"(seller verification required)"}</option></select></label>
    <label className="text-sm font-medium text-stone-700">Campus<select name="campus" required className="mt-1 h-11 w-full rounded-xl border border-stone-300 bg-white px-3"><option value="">Choose campus</option><option value="uturu">Uturu</option><option value="aba">Aba</option><option value="umuahia">Umuahia</option></select></label>
    <label className="text-sm font-medium text-stone-700">Neighbourhood / area<input name="neighbourhood" required maxLength={120} placeholder="e.g. Uturu main gate" className="mt-1 h-11 w-full rounded-xl border border-stone-300 px-3"/></label>
    <label className="text-sm font-medium text-stone-700">Accommodation type<select name="listing_type" required className="mt-1 h-11 w-full rounded-xl border border-stone-300 bg-white px-3"><option value="full_lodge">Full lodge / apartment</option><option value="single_room">Single room</option><option value="bed_space">Bed space</option><option value="roommate_request">Roommate request</option></select></label>
    <label className="text-sm font-medium text-stone-700">Rent amount (₦)<input name="rent_amount" type="number" min="0" max="100000000" required className="mt-1 h-11 w-full rounded-xl border border-stone-300 px-3"/></label>
    <label className="text-sm font-medium text-stone-700">Payment period<select name="payment_period" className="mt-1 h-11 w-full rounded-xl border border-stone-300 bg-white px-3"><option value="yearly">Yearly</option><option value="semester">Per semester</option><option value="monthly">Monthly</option><option value="one_time">One-time</option></select></label>
    <label className="text-sm font-medium text-stone-700">Phone number<input name="contact_phone" required minLength={10} maxLength={20} placeholder="080..." className="mt-1 h-11 w-full rounded-xl border border-stone-300 px-3"/></label>
    <label className="text-sm font-medium text-stone-700">WhatsApp (optional)<input name="contact_whatsapp" maxLength={20} placeholder="080..." className="mt-1 h-11 w-full rounded-xl border border-stone-300 px-3"/></label>
    <label className="text-sm font-medium text-stone-700">Available from (optional)<input name="available_from" type="date" className="mt-1 h-11 w-full rounded-xl border border-stone-300 px-3"/></label>
    <label className="text-sm font-medium text-stone-700 sm:col-span-2">Facilities (comma separated)<input name="facilities" maxLength={500} placeholder="Water, electricity, security, kitchen" className="mt-1 h-11 w-full rounded-xl border border-stone-300 px-3"/></label>
    <label className="text-sm font-medium text-stone-700 sm:col-span-2">Description<textarea name="description" required minLength={20} maxLength={2500} rows={5} placeholder="Describe the accommodation, terms, facilities and any important details." className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2"/></label>
   </div>
    <label className="text-sm font-medium text-stone-700">Accommodation photos (up to 5)<input name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple className="mt-1 block w-full rounded-xl border border-stone-300 p-3"/><span className="mt-1 block text-xs font-normal text-stone-500">JPEG, PNG or WebP. Maximum 5 MB each. Photos are stored privately until approval.</span></label>
   <Alert tone="warning">Listings are reviewed before publication. Do not post another person's property without permission. Students should inspect the property and confirm the advertiser's authority before paying.</Alert>
   <button className="h-12 w-full rounded-xl bg-brand-900 px-5 font-semibold text-white">Submit for review</button>
  </form>}
 </div>;
}
