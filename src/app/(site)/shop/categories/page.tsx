import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BookOpen, BriefcaseBusiness, Cable, Shirt, Smartphone, Utensils, Wrench, FlaskConical } from "lucide-react";
import { listCategories } from "@/lib/data/categories";

export const metadata: Metadata = { title: "Shop categories" };

const icons = [BookOpen, Cable, Smartphone, Shirt, Utensils, BriefcaseBusiness, Wrench, FlaskConical];

export default async function ShopCategoriesPage() {
  const categories = (await listCategories()).filter((category) => category.slug !== "condoms").slice(0, 8);
  return (
    <section className="space-y-6">
      <div>
        <Link href="/shop" className="text-sm font-semibold text-brand-700">← Back to shop</Link>
        <h1 className="mt-3 text-3xl font-bold text-stone-950">Explore categories</h1>
        <p className="mt-2 text-sm text-stone-600">Browse the things students need and sell around ABSU.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {categories.map((category, index) => {
          const Icon = icons[index % icons.length];
          return (
            <Link key={category.id} href={`/category/${category.slug}`} className="group flex min-h-36 flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:border-gold-400 hover:shadow-lg">
              <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-800"><Icon className="size-5" /></span>
              <span className="flex items-end justify-between gap-2 text-sm font-bold text-stone-900">{category.name}<ArrowUpRight className="size-4 shrink-0 text-stone-400 group-hover:text-brand-700" /></span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
