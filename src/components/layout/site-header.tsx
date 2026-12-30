import Link from "next/link";
import { ChevronDown, Heart, LayoutGrid, UserRound } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { SearchBox } from "@/components/layout/search-box";
import { CountBadge } from "@/components/ui/count-badge";
import { getUser } from "@/lib/auth";
import { getNavBadges } from "@/lib/data/badges";
import { listCategories } from "@/lib/data/categories";

// Keep the main navigation short. Less-used destinations remain available
// through the account area and footer instead of competing for attention.
export const mainLinks = [
  { href: "/shop", label: "Shop" },
  { href: "/lodges", label: "Accommodation" },
  { href: "/seller/apply", label: "Sell on ABSU Trade" },
  { href: "/hux", label: "Hux Agents" },
  { href: "/contact", label: "Help & Support" },
];

export async function SiteHeader() {
  const [user, categoryResults, badges] = await Promise.all([getUser(), listCategories(), getNavBadges()]);
  const categories = categoryResults.filter((category) => category.slug !== "condoms").slice(0, 8);
  const signedIn = Boolean(user);

  return (
    <header className="sticky top-0 z-[60] border-b border-stone-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex min-h-[68px] items-center gap-3 md:min-h-[76px]">
          <Logo />
          <div className="mx-auto hidden max-w-xl flex-1 md:block"><SearchBox id="header-search-desktop" /></div>
          <nav aria-label="Account" className="ml-auto hidden items-center gap-2 md:flex">
            <ThemeToggle />
            <Link href="/dashboard/saved" className="flex min-h-12 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-stone-700 hover:bg-stone-100">
              <span className="relative"><Heart className="size-5" aria-hidden /><CountBadge count={badges.saved} tone="neutral" /></span> Saved items
            </Link>
            <Link href={signedIn ? "/dashboard" : "/login"} className="flex min-h-12 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-stone-700 hover:bg-stone-100">
              <span className="relative"><UserRound className="size-5" aria-hidden /><CountBadge count={badges.notifications} /></span> {signedIn ? "My account" : "Log in"}
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-2 md:hidden"><ThemeToggle /><MobileMenu links={mainLinks} categories={categories.map((c) => ({ href: "/category/" + c.slug, label: c.name }))} signedIn={signedIn} attention={badges.notifications + badges.sellerOrders} /></div>
        </div>
        <div className="pb-3 md:hidden"><SearchBox id="header-search-mobile" /></div>
        <div className="hidden items-center gap-3 border-t border-stone-100 py-2.5 md:flex">
          <details className="group relative">
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-xl bg-brand-900 px-4 text-sm font-semibold text-white marker:hidden"><LayoutGrid className="size-5" aria-hidden /> Browse categories <ChevronDown className="size-4 transition group-open:rotate-180" aria-hidden /></summary>
            <div className="absolute left-0 top-14 z-50 w-72 rounded-2xl border border-stone-200 bg-white p-2 shadow-xl">
              {categories.length === 0 ? <p className="p-3 text-sm text-stone-600">No categories yet</p> : categories.map((c) => <Link key={c.id} href={"/category/" + c.slug} className="block min-h-12 rounded-xl px-3 py-3 text-base font-medium text-stone-800 hover:bg-brand-50">{c.name}</Link>)}
            </div>
          </details>
          <nav aria-label="Main" className="flex flex-1 items-center justify-around gap-1">{mainLinks.map((l) => <Link key={l.href} href={l.href} className="flex min-h-12 items-center rounded-lg px-3 text-sm font-semibold text-stone-700 hover:bg-brand-50 hover:text-brand-900">{l.label}</Link>)}</nav>
        </div>
      </div>
    </header>
  );
}
