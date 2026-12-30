import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import type { NavItem } from "@/components/layout/sidebar-nav";
import { getRoles, requireUser } from "@/lib/auth";

const items: NavItem[] = [
  { href: "/hux/dashboard", label: "Overview", icon: "overview", exact: true },
  { href: "/hux/dashboard/properties", label: "My properties", icon: "boxes" },
  { href: "/hux/dashboard/enquiries", label: "Enquiries", icon: "mail" },
  { href: "/hux/dashboard/viewings", label: "Viewing requests", icon: "orders" },
  { href: "/hux/dashboard/subscription", label: "Subscription", icon: "wallet" },
  { href: "/hux/dashboard/settings", label: "Profile & settings", icon: "settings" },
];

export default async function HuxDashboardLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/hux/dashboard");
  const roles = await getRoles(user.id);
  if (!roles.includes("hux_agent")) redirect("/dashboard");
  return <AppShell area="Hux Agent" items={items} switchLinks={[{ href: "/lodges", label: "Accommodation marketplace" }, ...(roles.includes("seller") ? [{ href: "/seller", label: "Seller area" }] : []), { href: "/dashboard", label: "My account" }]}>{children}</AppShell>;
}
