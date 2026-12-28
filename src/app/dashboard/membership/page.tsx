import { redirect } from "next/navigation";
import { getRoles, requireUser } from "@/lib/auth";

export const metadata = { title: "Seller membership", robots: { index: false } };

export default async function LegacyMembershipPage() {
  const user = await requireUser("/dashboard/membership");
  const roles = await getRoles(user.id);
  redirect(roles.includes("seller") ? "/seller/settings/payouts" : "/dashboard");
}
