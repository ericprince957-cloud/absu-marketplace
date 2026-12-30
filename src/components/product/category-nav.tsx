import Link from "next/link";
import { ArrowUpRight, LayoutGrid } from "lucide-react";
import { categoryVisual } from "@/lib/category-visual";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";

export function CategoryCircles({ categories }: { categories: Category[] }) {
  const visibleCategories = categories.slice(0, 7);
  return (
    <ul className="grid grid-cols-4 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-4">
      {visibleCategories.map((category) => {
        const { Icon } = categoryVisual(category.name, category.slug);
        return (
          <li key={category.id} className="min-w-0">
            <Link href={`/category/${category.slug}`} className="glass-panel group flex h-full flex-col items-center px-2 py-4 text-center active:scale-[0.98]">
              <span className="grid size-12 place-items-center rounded-2xl border border-cyan-300/15 bg-gradient-to-br from-cyan-400/15 to-blue-500/10 text-cyan-200 transition group-hover:scale-105 group-hover:border-cyan-300/40 sm:size-14">
                <Icon className="size-6 sm:size-7" strokeWidth={1.8} aria-hidden />
              </span>
              <span className="mt-3 line-clamp-2 min-h-9 w-full text-xs font-semibold leading-snug text-slate-100 sm:text-sm">{category.name}</span>
            </Link>
          </li>
        );
      })}
      <li className="min-w-0">
        <Link href="/marketplace" className="glass-panel group flex h-full flex-col items-center px-2 py-4 text-center active:scale-[0.98]">
          <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 text-white shadow-lg shadow-cyan-500/15 sm:size-14">
            <LayoutGrid className="size-6 sm:size-7" aria-hidden />
          </span>
          <span className="mt-3 inline-flex min-h-9 items-center justify-center gap-1 text-xs font-bold text-cyan-200 sm:text-sm">View all <ArrowUpRight className="size-4" aria-hidden /></span>
        </Link>
      </li>
    </ul>
  );
}

export function CategoryChips({ categories, activeId }: { categories: Category[]; activeId?: string }) {
  if (categories.length === 0) return null;
  const chip = "inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition active:scale-95";
  return (
    <nav aria-label="Categories" className="snap-row hidden sm:flex sm:mx-0 sm:flex-wrap gap-2">
      <Link href="/marketplace" className={cn(chip, !activeId ? "bg-cyan-400 text-slate-950" : "glass-panel text-slate-200")}>All</Link>
      {categories.map((category) => (
        <Link key={category.id} href={`/category/${category.slug}`} aria-current={category.id === activeId ? "page" : undefined} className={cn(chip, category.id === activeId ? "bg-cyan-400 text-slate-950" : "glass-panel text-slate-200")}>{category.name}</Link>
      ))}
    </nav>
  );
}
