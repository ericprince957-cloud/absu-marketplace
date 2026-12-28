import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Seller membership", robots: { index: false } };

export default async function LegacyMembershipPage() {
  const user = await requireUser("/dashboard/membership");
  redirect("/seller/settings/payouts");
}
