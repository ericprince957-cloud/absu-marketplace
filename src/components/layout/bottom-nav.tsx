"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Heart, Home, ShoppingBag, UserRound, type LucideIcon } from "lucide-react";
import { CountBadge } from "@/components/ui/count-badge";
import type { NavBadges } from "@/lib/data/badges";
import { cn } from "@/lib/utils";

interface Tab {
  href: string;
  label: string;
  Icon: LucideIcon;
  match: (path: string) => boolean;
  badge?: number;
  tone?: "alert" | "neutral";
}

/**
 * Bottom tab bar for phones (hidden from tablet width up).
 * Hidden on product and property pages, which have their own sticky action bar.
 */
export function BottomNav({ signedIn, badges }: { signedIn: boolean; badges?: NavBadges }) {
  const pathname = usePathname();
  if (pathname.startsWith("/product/") || /^\/accommodation\/[0-9a-f-]{36}$/i.test(pathname)) return null;

  const tabs: Tab[] = [
    { href: "/", label: "Home", Icon: Home, match: (p) => p === "/" },
    { href: "/marketplace", label: "Shop", Icon: ShoppingBag, match: (p) => p.startsWith("/marketplace") || p.startsWith("/category") || p.startsWith("/search") },
    { href: "/accommodation", label: "Lodges", Icon: Building2, match: (p) => p.startsWith("/accommodation") },
    { href: "/dashboard/saved", label: "Saved", Icon: Heart, match: (p) => p.startsWith("/dashboard/saved"), badge: badges?.saved, tone: "neutral" },
    {
      href: signedIn ? "/dashboard" : "/login",
      label: signedIn ? "Profile" : "Log in",
      Icon: UserRound,
      badge: (badges?.notifications ?? 0) + (badges?.sellerOrders ?? 0),
      match: (p) => (p.startsWith("/dashboard") && !p.startsWith("/dashboard/saved")) || p.startsWith("/seller") || p === "/login" || p === "/register",
    },
  ];

  return (
    <nav aria-label="Primary" className="pb-safe fixed inset-x-0 bottom-0 z-50 border-t border-stone-200 bg-white md:hidden">
      <ul className="mx-auto grid h-[68px] max-w-md grid-cols-5">
        {tabs.map(({ href, label, Icon, match, badge, tone }) => {
          const active = match(pathname);
          return (
            <li key={label}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn("flex h-full flex-col items-center justify-center gap-1 text-[11px]", active ? "font-bold text-brand-900" : "font-medium text-stone-500")}
              >
                <span className="relative">
                  <Icon className="size-[22px]" strokeWidth={active ? 2.3 : 1.7} aria-hidden />
                  <CountBadge count={badge ?? 0} tone={tone} />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
