import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { requireUser, getRoles } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { HuxPropertyEditForm } from "@/components/hux/hux-property-edit-form";

export const metadata = { title: "Edit accommodation listing", robots: { index: false } };

export default async function EditHuxPropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("/hux/dashboard/properties");
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) notFound();
  const { id } = await params;
  const supabase = await createClient();
  const { data: listing } = await supabase.from("accommodation_listings")
    .select("id,title,description,campus,neighbourhood,listing_type,rent_amount,payment_period,spaces,facilities,available_from")
    .eq("id", id).eq("owner_id", user.id).maybeSingle();
  if (!listing) notFound();

  return <div className="mx-auto max-w-3xl space-y-5">
    <Link href="/hux/dashboard/properties" className="inline-flex items-center gap-2 text-sm font-semibold text-stone-600"><ArrowLeft className="size-4" /> Back to properties</Link>
    <PageHeader title="Edit property details" description="Update the listing without creating a duplicate. Its availability status, enquiries and listing history will be preserved." />
    <HuxPropertyEditForm listing={listing} />
  </div>;
}
