import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import type { NavItem } from "@/components/layout/sidebar-nav";
import { getRoles, requireUser } from "@/lib/auth";

export const metadata = { title: { default: "My account", template: "%s | My account" }, robots: { index: false } };

const items: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: "overview", exact: true },
  { href: "/dashboard/profile", label: "Profile", icon: "profile" },
  { href: "/dashboard/property-enquiries", label: "Property enquiries", icon: "mail" },
  { href: "/dashboard/viewings", label: "Viewing requests", icon: "orders" },
  { href: "/dashboard/orders", label: "My orders", icon: "orders" },
  { href: "/dashboard/saved", label: "Saved products", icon: "saved" },
  { href: "/dashboard/saved-accommodation", label: "Saved accommodation", icon: "saved" },
  { href: "/dashboard/notifications", label: "Notifications", icon: "bell" },
];

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/dashboard");
  const roles = await getRoles(user.id);

  const switchLinks = [
    { href: "/marketplace", label: "Marketplace" },
    roles.includes("seller") ? { href: "/seller", label: "Seller area" } : { href: "/seller/apply", label: "Become a seller" },
    ...(roles.includes("hux_agent") ? [{ href: "/hux/dashboard", label: "Hux Agent area" }] : []),
    ...(roles.includes("admin") ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  return (
    <AppShell area="My account" items={items} switchLinks={switchLinks}>
      {children}
    </AppShell>
  );
}
