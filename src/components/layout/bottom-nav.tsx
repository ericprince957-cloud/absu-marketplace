"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ShoppingBag, Building2, UserRound, type LucideIcon } from "lucide-react";
import type { NavBadges } from "@/lib/data/badges";
import { CountBadge } from "@/components/ui/count-badge";

const tabs: { href: string; label: string; Icon: LucideIcon; active: (path: string) => boolean }[] = [
  { href: "/", label: "Home", Icon: Home, active: (p) => p === "/" },
  { href: "/shop", label: "Shop", Icon: ShoppingBag, active: (p) => p.startsWith("/shop") || p.startsWith("/marketplace") || p.startsWith("/category") || p.startsWith("/product") || p.startsWith("/listing") },
  { href: "/lodges", label: "Accommodation", Icon: Building2, active: (p) => p.startsWith("/lodges") || p.startsWith("/hux") },
  { href: "/dashboard", label: "My account", Icon: UserRound, active: (p) => p.startsWith("/profile") || p.startsWith("/dashboard") || p.startsWith("/login") || p.startsWith("/register") },
];

export function BottomNav({ signedIn, badges }: { signedIn: boolean; badges?: NavBadges }) {
  const pathname = usePathname();
  if (pathname.startsWith("/product/") || pathname.startsWith("/listing/")) return null;
  return (
    <nav aria-label="Main navigation" className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] md:hidden">
      <ul className="pointer-events-auto mx-auto grid h-[76px] max-w-[430px] grid-cols-4 items-center gap-1 rounded-2xl border border-stone-300 bg-white p-1.5 shadow-[0_10px_30px_rgba(8,33,26,0.14)]">
        {tabs.map(({ href, label, Icon, active }) => {
          const selected = active(pathname);
          const destination = label === "My account" && !signedIn ? "/login" : href;
          const count = label === "My account" ? badges?.notifications ?? 0 : 0;
          return (
            <li key={label} className="min-w-0">
              <Link href={destination} aria-current={selected ? "page" : undefined}
                className={`relative flex min-h-[62px] flex-col items-center justify-center gap-1 rounded-xl px-1 text-[12px] font-bold transition ${selected ? "bg-brand-900 text-white" : "text-stone-700 hover:bg-stone-100"}`}>
                <span className="relative"><Icon className="size-6" aria-hidden /><CountBadge count={count} /></span>
                <span className="text-center leading-tight">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
