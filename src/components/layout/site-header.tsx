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

export const mainLinks = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/seller/apply", label: "Sell" },
  { href: "/lodges", label: "Accommodation" },
  { href: "/hux", label: "Hux Agents" },
  { href: "/orders", label: "Orders" },
  { href: "/about", label: "About" },
  { href: "/connect", label: "ABSU Connect" },
  { href: "/contact", label: "Support" },
];

export async function SiteHeader() {
  const [user, categoryResults, badges] = await Promise.all([getUser(), listCategories(), getNavBadges()]);
  const categories = categoryResults.filter((category) => category.slug !== "condoms").slice(0, 8);
  const signedIn = Boolean(user);

  return (
    <header className="sticky top-0 z-[60] border-b border-cyan-300/10 bg-slate-950/85 shadow-lg shadow-black/10 backdrop-blur-2xl">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex h-[64px] items-center gap-4 md:h-[76px]">
          <Logo light />
          <div className="mx-auto hidden max-w-xl flex-1 md:block"><SearchBox id="header-search-desktop" /></div>
          <nav aria-label="Account" className="ml-auto hidden items-center gap-2 md:flex">
            <ThemeToggle />
            <Link href="/dashboard/saved" className="grid min-h-12 min-w-16 place-items-center gap-0.5 rounded-xl border border-cyan-300/10 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-cyan-300/30 hover:bg-cyan-300/5 hover:text-cyan-200">
              <span className="relative"><Heart className="size-5" aria-hidden /><CountBadge count={badges.saved} tone="neutral" /></span> Saved
            </Link>
            <Link href={signedIn ? "/dashboard" : "/login"} className="grid min-h-12 min-w-16 place-items-center gap-0.5 rounded-xl border border-cyan-300/10 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-cyan-300/30 hover:bg-cyan-300/5 hover:text-cyan-200">
              <span className="relative"><UserRound className="size-5" aria-hidden /><CountBadge count={badges.notifications} /></span> {signedIn ? "Account" : "Log in"}
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-1 md:hidden"><ThemeToggle /><MobileMenu links={mainLinks} categories={categories.map((c) => ({ href: "/category/" + c.slug, label: c.name }))} signedIn={signedIn} attention={badges.notifications + badges.sellerOrders} /></div>
        </div>
        <div className="pb-3 md:hidden"><SearchBox id="header-search-mobile" /></div>
        <div className="hidden items-center gap-2 border-t border-cyan-300/10 py-2.5 md:flex">
          <details className="group relative">
            <summary className="flex h-11 cursor-pointer list-none items-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-400/10 px-4 text-sm font-semibold text-cyan-100 transition hover:border-cyan-300/40 hover:bg-cyan-400/15 marker:hidden"><LayoutGrid className="size-4" aria-hidden /> All Categories <ChevronDown className="size-4 transition group-open:rotate-180" aria-hidden /></summary>
            <div className="absolute left-0 top-12 z-50 w-64 rounded-2xl border border-cyan-300/20 bg-slate-900/95 p-2 shadow-2xl shadow-black/40 backdrop-blur-xl">
              {categories.length === 0 ? <p className="p-3 text-sm text-slate-400">No categories yet</p> : categories.map((c) => <Link key={c.id} href={"/category/" + c.slug} className="block rounded-xl px-3 py-3 text-sm font-medium text-slate-200 transition hover:bg-cyan-300/10 hover:text-cyan-100">{c.name}</Link>)}
            </div>
          </details>
          <nav aria-label="Main" className="flex flex-1 items-center justify-around gap-1">{mainLinks.map((l) => <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-cyan-300/10 hover:text-cyan-200">{l.label}</Link>)}</nav>
        </div>
      </div>
    </header>
  );
}
