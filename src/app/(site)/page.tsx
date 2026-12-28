import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, MapPin, Search, ShieldCheck, Store, UserRoundCheck } from "lucide-react";
import { CategoryCircles } from "@/components/product/category-nav";
import { ProductRow } from "@/components/product/product-grid";
import { SearchBox } from "@/components/layout/search-box";
import { LinkButton } from "@/components/ui/button";
import { listCategories } from "@/lib/data/categories";
import { listProducts } from "@/lib/data/products";
import { createClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/utils";

function SectionHeading({ id, title, href, cta = "View all" }: { id: string; title: string; href?: string; cta?: string }) {
  return <div className="mb-4 flex items-end justify-between gap-4 sm:mb-5"><h2 id={id} className="text-[22px] font-semibold text-brand-950 sm:text-3xl">{title}</h2>{href ? <Link href={href} className="inline-flex h-10 shrink-0 items-center gap-1 text-sm font-semibold text-brand-700">{cta}<ArrowRight className="size-4" /></Link> : null}</div>;
}

export default async function HomePage() {
  const supabase = await createClient();
  const [categoryResults, { products }, lodgeResult] = await Promise.all([
    listCategories(),
    listProducts({ pageSize: 8 }),
    supabase.from("accommodation_listings")
      .select("id,title,neighbourhood,rent_amount,payment_period,availability_status")
      .eq("status", "approved")
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(6),
  ]);
  const categories = categoryResults.filter((category) => category.slug !== "condoms").slice(0, 8);
  const lodges = lodgeResult.data ?? [];

  return (
    <div className="space-y-10 sm:space-y-14">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-[#122a24] px-5 py-8 text-white sm:px-10 sm:py-14 lg:px-14">
        <div aria-hidden className="absolute -right-16 -top-20 -z-10 size-72 rounded-full bg-emerald-400/20 blur-3xl sm:size-[28rem]" />
        <div aria-hidden className="absolute -bottom-28 left-1/3 -z-10 size-64 rounded-full bg-amber-300/10 blur-3xl" />
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-100"><ShieldCheck className="size-4" /> The ABSU community marketplace</span>
          <h1 className="mt-5 max-w-2xl font-display text-[38px] font-extrabold leading-[1.04] tracking-tight sm:text-6xl">Shop campus essentials. <span className="text-emerald-300">Find your next place to stay.</span></h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-emerald-50/80 sm:text-lg">Discover products from campus sellers and accommodation from verified Hux Agents — all in one place built for the ABSU community.</p>
          <div className="mt-6 max-w-2xl"><SearchBox id="hero-search" className="[&_input]:border-white/20 [&_input]:bg-white [&_input]:text-stone-950" /></div>
          <div className="mt-5 flex flex-wrap gap-3">
            <LinkButton href="/shop" size="lg">Explore products <ArrowRight className="ml-2 size-4" /></LinkButton>
            <LinkButton href="/lodges" size="lg" variant="outline" className="border-white/30 bg-white/5 text-white hover:bg-white/10">Find accommodation</LinkButton>
          </div>
        </div>
        <div className="mt-9 grid grid-cols-3 gap-2 border-t border-white/15 pt-5 sm:mt-12 sm:max-w-2xl sm:gap-6">
          <div><p className="font-display text-xl font-bold sm:text-2xl">Free</p><p className="mt-1 text-[11px] text-emerald-100/75 sm:text-xs">To browse</p></div>
          <div><p className="font-display text-xl font-bold sm:text-2xl">10%</p><p className="mt-1 text-[11px] text-emerald-100/75 sm:text-xs">Seller commission</p></div>
          <div><p className="font-display text-xl font-bold sm:text-2xl">₦1,500</p><p className="mt-1 text-[11px] text-emerald-100/75 sm:text-xs">Hux Agent / 30 days</p></div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        <Link href="/seller/apply" className="group flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-5 transition hover:border-brand-300 hover:shadow-sm">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-800"><Store className="size-6" /></span>
          <span className="min-w-0 flex-1"><strong className="block text-base text-stone-950">Start selling</strong><span className="mt-1 block text-sm leading-5 text-stone-600">No monthly seller fee. Keep 90% of eligible product sales.</span></span>
          <ArrowRight className="size-5 shrink-0 text-brand-700 transition group-hover:translate-x-1" />
        </Link>
        <Link href="/hux" className="group flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-5 transition hover:border-brand-300 hover:shadow-sm">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-800"><Building2 className="size-6" /></span>
          <span className="min-w-0 flex-1"><strong className="block text-base text-stone-950">Become a Hux Agent</strong><span className="mt-1 block text-sm leading-5 text-stone-600">Verified property profile, listings and enquiries for ₦1,500 / 30 days.</span></span>
          <ArrowRight className="size-5 shrink-0 text-brand-700 transition group-hover:translate-x-1" />
        </Link>
      </section>

      {categories.length > 0 ? <section aria-labelledby="categories-heading"><SectionHeading id="categories-heading" title="Shop by category" /><CategoryCircles categories={categories} /></section> : null}

      <section aria-labelledby="fresh-heading">
        <SectionHeading id="fresh-heading" title="Fresh on campus" href="/shop" />
        {products.length ? <ProductRow products={products} /> : <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-10 text-center"><p className="font-semibold text-stone-900">The marketplace is getting ready</p><p className="mt-1 text-sm text-stone-600">Approved product listings will appear here.</p><LinkButton href="/seller/apply" className="mt-4">Apply to sell</LinkButton></div>}
      </section>

      <section aria-labelledby="hux-heading" className="overflow-hidden rounded-3xl border border-emerald-100 bg-[#edf5ef] p-5 sm:p-8">
        <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
          <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-800">Hux accommodation</p><h2 id="hux-heading" className="mt-2 font-display text-2xl font-extrabold text-brand-950 sm:text-4xl">Find a place — with more confidence.</h2><p className="mt-3 text-sm leading-7 text-stone-700">Compare accommodation listings, review verified agent profiles, check when availability was last confirmed and request a viewing through ABSU Trade.</p><div className="mt-5 flex flex-wrap gap-3"><LinkButton href="/lodges">Browse accommodation</LinkButton><LinkButton href="/hux" variant="outline">How Hux works</LinkButton></div></div>
          <div className="grid grid-cols-2 gap-3 md:w-64"><div className="rounded-2xl bg-white p-4"><BadgeCheck className="size-6 text-emerald-700" /><p className="mt-3 text-sm font-bold text-stone-950">Verified agents</p><p className="mt-1 text-xs leading-5 text-stone-600">Identity reviewed by admins.</p></div><div className="rounded-2xl bg-white p-4"><UserRoundCheck className="size-6 text-emerald-700" /><p className="mt-3 text-sm font-bold text-stone-950">Live availability</p><p className="mt-1 text-xs leading-5 text-stone-600">Reminder system for stale listings.</p></div></div>
        </div>
      </section>

      {lodges.length > 0 ? <section aria-labelledby="lodges-heading"><SectionHeading id="lodges-heading" title="Recently listed accommodation" href="/lodges" /><div className="snap-row gap-3 pb-2">{lodges.map((lodge) => <Link key={lodge.id} href={"/lodges/" + lodge.id} className="w-[240px] overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-lg"><div className="grid aspect-[16/9] place-items-center bg-emerald-50 text-emerald-800"><Building2 className="size-9" /></div><div className="space-y-2 p-3"><p className="line-clamp-1 font-bold text-stone-900">{lodge.title}</p><p className="flex items-center gap-1 text-xs text-stone-500"><MapPin className="size-3.5" />{lodge.neighbourhood}</p><p className="font-display text-xl font-bold text-brand-900">{formatNaira(Number(lodge.rent_amount))}<span className="ml-1 font-sans text-xs font-medium text-stone-500">/{lodge.payment_period}</span></p></div></Link>)}</div></section> : null}

      <section className="grid gap-4 border-t border-stone-200 pt-8 sm:grid-cols-3">
        <div className="space-y-2"><span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-800"><Search className="size-5" /></span><h2 className="font-bold text-stone-950">Discover</h2><p className="text-sm leading-6 text-stone-600">Search products and accommodation with clear details and useful filters.</p></div>
        <div className="space-y-2"><span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-800"><ShieldCheck className="size-5" /></span><h2 className="font-bold text-stone-950">Transact with clarity</h2><p className="text-sm leading-6 text-stone-600">Product payments go through Paystack checkout, with order updates kept in your ABSU Trade account.</p></div>
        <div className="space-y-2"><span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-800"><UserRoundCheck className="size-5" /></span><h2 className="font-bold text-stone-950">Stay informed</h2><p className="text-sm leading-6 text-stone-600">Follow order updates, send property enquiries and request accommodation viewings on the platform.</p></div>
      </section>
    </div>
  );
}
