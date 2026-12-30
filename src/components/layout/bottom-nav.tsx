"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Heart, Home, ShoppingBag, UserRound, type LucideIcon } from "lucide-react";
import type { NavBadges } from "@/lib/data/badges";
import { CountBadge } from "@/components/ui/count-badge";

const tabs: { href: string; label: string; Icon: LucideIcon; active: (path: string) => boolean }[] = [
  { href: "/", label: "Home", Icon: Home, active: (p) => p === "/" },
  { href: "/shop", label: "Shop", Icon: ShoppingBag, active: (p) => p.startsWith("/shop") || p.startsWith("/marketplace") || p.startsWith("/category") || p.startsWith("/product") || p.startsWith("/listing") },
  { href: "/lodges", label: "Lodges", Icon: Building2, active: (p) => p.startsWith("/lodges") },
  { href: "/dashboard/saved", label: "Saved", Icon: Heart, active: (p) => p.startsWith("/dashboard/saved") },
  { href: "/profile", label: "Profile", Icon: UserRound, active: (p) => p.startsWith("/profile") || p.startsWith("/dashboard") || p.startsWith("/login") || p.startsWith("/register") },
];

export function BottomNav({ signedIn, badges }: { signedIn: boolean; badges?: NavBadges }) {
  const pathname = usePathname();
  if (pathname.startsWith("/product/") || pathname.startsWith("/listing/")) return null;
  return (
    <nav aria-label="Primary" className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(env(safe-area-inset-bottom),0.5rem)] md:hidden">
      <ul className="pointer-events-auto mx-auto grid h-[68px] max-w-[430px] grid-cols-5 items-center gap-1 rounded-2xl border border-stone-200 bg-white/95 p-1.5 shadow-[0_10px_30px_rgba(8,33,26,0.14)] backdrop-blur">
        {tabs.map(({ href, label, Icon, active }) => {
          const selected = active(pathname);
          const destination = label === "Profile" && !signedIn ? "/login" : href;
          const count = label === "Saved" ? badges?.saved ?? 0 : label === "Profile" ? badges?.notifications ?? 0 : 0;
          return (
            <li key={label} className="min-w-0">
              <Link href={destination} aria-current={selected ? "page" : undefined}
                className={`relative flex h-[54px] flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold transition ${selected ? "bg-brand-900 text-white" : "text-stone-500 hover:bg-stone-100"}`}>
                <span className="relative"><Icon className="size-5" aria-hidden /><CountBadge count={count} tone={label === "Saved" ? "neutral" : "alert"} /></span>
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
