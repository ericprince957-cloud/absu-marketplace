import Link from "next/link";
import { LayoutGrid } from "lucide-react";
import { categoryVisual } from "@/lib/category-visual";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";

/** Visual category shortcuts on the home page, inspired by familiar shopping apps. */
export function CategoryCircles({ categories }: { categories: Category[] }) {
  const visibleCategories = categories.slice(0, 7);
  const tile = "flex h-full flex-col items-center gap-2 rounded-2xl bg-white px-1.5 py-3 text-center transition active:scale-[0.98] sm:py-4 sm:hover:shadow-md";
  const label = "line-clamp-2 min-h-8 w-full text-[11px] font-semibold leading-tight text-stone-800 sm:text-sm";

  return (
    <ul className="grid grid-cols-4 gap-2.5 sm:gap-4 lg:grid-cols-8">
      {visibleCategories.map((category) => {
        const { Icon } = categoryVisual(category.name, category.slug);
        return (
          <li key={category.id} className="min-w-0">
            <Link href={`/category/${category.slug}`} className={tile}>
              <span className="grid size-12 place-items-center rounded-xl bg-stone-100 text-brand-900">
                <Icon className="size-6" strokeWidth={1.7} aria-hidden />
              </span>
              <span className={label}>{category.name}</span>
            </Link>
          </li>
        );
      })}
      <li className="min-w-0">
        <Link href="/marketplace" className={tile}>
          <span className="grid size-12 place-items-center rounded-xl bg-brand-900 text-white">
            <LayoutGrid className="size-6" aria-hidden />
          </span>
          <span className={label}>View all</span>
        </Link>
      </li>
    </ul>
  );
}

/** Compact swipeable pills for listing pages. */
export function CategoryChips({ categories, activeId }: { categories: Category[]; activeId?: string }) {
  if (categories.length === 0) return null;
  const chip = "inline-flex h-10 items-center rounded-full px-4 text-sm font-medium whitespace-nowrap transition active:scale-95";
  return (
    <nav aria-label="Categories" className="snap-row hidden sm:flex sm:mx-0 sm:flex-wrap gap-2">
      <Link href="/marketplace" className={cn(chip, !activeId ? "bg-brand-900 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200")}>
        All
      </Link>
      {categories.map((category) => (
        <Link
          key={category.id}
          href={`/category/${category.slug}`}
          aria-current={category.id === activeId ? "page" : undefined}
          className={cn(chip, category.id === activeId ? "bg-brand-900 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200")}
        >
          {category.name}
        </Link>
      ))}
    </nav>
  );
}
