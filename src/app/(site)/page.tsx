import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, MapPin, Search, ShieldCheck, Store, UserRoundCheck, GraduationCap, PackageCheck } from "lucide-react";
import { CategoryCircles } from "@/components/product/category-nav";
import { ProductRow } from "@/components/product/product-grid";
import { SearchBox } from "@/components/layout/search-box";
import { listCategories } from "@/lib/data/categories";
import { listProducts } from "@/lib/data/products";
import { createClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/utils";

function SectionHeading({ id, title, description, href, cta = "View all" }: { id: string; title: string; description?: string; href?: string; cta?: string }) {
  return (
    <div className="mb-5 flex flex-col gap-2 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 id={id} className="text-2xl font-extrabold text-slate-100 sm:text-3xl">{title}</h2>
        {description ? <p className="mt-1 text-sm leading-6 text-slate-400 sm:text-base">{description}</p> : null}
      </div>
      {href ? <Link href={href} className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl border border-cyan-300/20 px-4 text-sm font-bold text-cyan-200 transition hover:bg-cyan-300/10 sm:self-auto">{cta}<ArrowRight className="size-4" /></Link> : null}
    </div>
  );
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
    <div className="space-y-12 sm:space-y-16">
      <section className="relative isolate -mx-4 overflow-hidden border-y border-cyan-300/10 bg-slate-950 px-5 py-16 text-center sm:mx-0 sm:rounded-[2rem] sm:border sm:px-10 sm:py-24">
        <div aria-hidden className="hero-orb -left-24 -top-20 size-72 bg-cyan-400 sm:size-[30rem]" />
        <div aria-hidden className="hero-orb hero-orb-two -right-24 top-1/4 size-72 bg-blue-600 sm:size-[26rem]" />
        <div aria-hidden className="hero-orb hero-orb-three bottom-[-10rem] left-1/3 size-64 bg-violet-600" />
        <div className="relative z-10 mx-auto max-w-3xl">
          <span className="inline-flex min-h-10 items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-xs font-bold text-cyan-200 sm:text-sm">
            <GraduationCap className="size-4" /> Made for the ABSU community
          </span>
          <h1 className="mt-7 text-4xl font-black leading-[1.08] tracking-tight text-white sm:text-6xl lg:text-7xl">
            Your campus. <span className="gradient-text">Your marketplace.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:text-xl sm:leading-8">
            Buy and sell what you need, discover student services and find accommodation around ABSU — all in one place.
          </p>
          <div className="mx-auto mt-8 max-w-2xl text-left"><SearchBox id="hero-search" /></div>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/shop" className="cyber-button inline-flex min-h-14 items-center justify-center gap-2 rounded-xl px-7 text-base font-extrabold transition">
              Start shopping <ArrowRight className="size-5" />
            </Link>
            <Link href="/lodges" className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl border border-cyan-300/30 bg-slate-900/60 px-7 text-base font-bold text-cyan-100 transition hover:border-cyan-200/60 hover:bg-cyan-300/10">
              Find accommodation <Building2 className="size-5" />
            </Link>
          </div>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm font-medium text-slate-400">
            <span className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-cyan-300" /> Secure checkout</span>
            <span className="inline-flex items-center gap-2"><PackageCheck className="size-4 text-cyan-300" /> Track your orders</span>
            <span className="inline-flex items-center gap-2"><BadgeCheck className="size-4 text-cyan-300" /> ABSU community</span>
          </div>
        </div>
      </section>

      {categories.length > 0 ? (
        <section aria-labelledby="categories-heading">
          <SectionHeading id="categories-heading" title="Explore categories" description="Choose what you are looking for." href="/marketplace" cta="All categories" />
          <CategoryCircles categories={categories} />
        </section>
      ) : null}

      <section aria-labelledby="fresh-heading">
        <SectionHeading id="fresh-heading" title="Fresh on campus" description="Recently listed products and services from the ABSU community." href="/shop" cta="Browse all products" />
        {products.length ? <ProductRow products={products} /> : (
          <div className="glass-panel px-6 py-12 text-center">
            <PackageCheck className="mx-auto size-10 text-cyan-300" />
            <p className="mt-3 text-lg font-bold text-slate-100">The marketplace is getting ready</p>
            <p className="mt-1 text-sm text-slate-400">Approved product listings will appear here.</p>
            <Link href="/seller/apply" className="cyber-button mt-5 inline-flex min-h-12 items-center justify-center rounded-xl px-5 text-sm font-bold">Apply to sell</Link>
          </div>
        )}
      </section>

      <section aria-labelledby="hux-heading" className="glass-panel relative isolate overflow-hidden p-5 sm:p-9">
        <div aria-hidden className="absolute -right-20 -top-24 -z-10 size-72 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="grid items-center gap-7 md:grid-cols-[1fr_auto]">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-cyan-300"><Building2 className="size-4" /> Hux accommodation</p>
            <h2 id="hux-heading" className="mt-3 text-3xl font-black leading-tight text-white sm:text-4xl">Find a place to stay around ABSU.</h2>
            <p className="mt-3 text-sm leading-7 text-slate-300 sm:text-base">Compare accommodation listings, review verified agent profiles, check when availability was last confirmed and request a viewing through ABSU Trade.</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link href="/lodges" className="cyber-button inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition">Browse accommodation <ArrowRight className="size-4" /></Link>
              <Link href="/hux" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-cyan-300/25 px-5 text-sm font-bold text-cyan-100 transition hover:bg-cyan-300/10">How Hux works</Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 md:w-64">
            <div className="glass-panel p-4"><BadgeCheck className="size-7 text-cyan-300" /><p className="mt-3 text-sm font-bold text-slate-100">Verified agents</p><p className="mt-1 text-xs leading-5 text-slate-400">Identity reviewed by admins.</p></div>
            <div className="glass-panel p-4"><UserRoundCheck className="size-7 text-blue-300" /><p className="mt-3 text-sm font-bold text-slate-100">Live availability</p><p className="mt-1 text-xs leading-5 text-slate-400">Reminders for stale listings.</p></div>
          </div>
        </div>
      </section>

      {lodges.length > 0 ? (
        <section aria-labelledby="lodges-heading">
          <SectionHeading id="lodges-heading" title="Recently listed accommodation" description="Explore available places near campus." href="/lodges" cta="See all places" />
          <div className="snap-row gap-4 pb-3">
            {lodges.map((lodge) => (
              <Link key={lodge.id} href={"/lodges/" + lodge.id} className="glass-panel w-[250px] overflow-hidden">
                <div className="grid aspect-[16/9] place-items-center border-b border-cyan-300/10 bg-gradient-to-br from-cyan-400/10 to-blue-500/10 text-cyan-200"><Building2 className="size-10" /></div>
                <div className="space-y-2 p-4">
                  <p className="line-clamp-1 font-bold text-slate-100">{lodge.title}</p>
                  <p className="flex items-center gap-1 text-xs text-slate-400"><MapPin className="size-3.5" />{lodge.neighbourhood}</p>
                  <p className="text-xl font-extrabold text-cyan-300">{formatNaira(Number(lodge.rent_amount))}<span className="ml-1 text-xs font-semibold text-slate-400">/{lodge.payment_period}</span></p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2">
        <Link href="/pricing" className="glass-panel group flex min-h-32 items-center gap-4 p-5">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-cyan-400/10 text-cyan-200"><Store className="size-7" /></span>
          <span className="min-w-0 flex-1"><strong className="block text-lg text-slate-100">Start selling on ABSU Trade</strong><span className="mt-1 block text-sm leading-6 text-slate-400">No monthly seller fee. Keep 90% of eligible product sales.</span></span>
          <ArrowRight className="size-5 shrink-0 text-cyan-300 transition group-hover:translate-x-1" />
        </Link>
        <Link href="/hux" className="glass-panel group flex min-h-32 items-center gap-4 p-5">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-blue-400/10 text-blue-200"><Building2 className="size-7" /></span>
          <span className="min-w-0 flex-1"><strong className="block text-lg text-slate-100">Become a Hux Agent</strong><span className="mt-1 block text-sm leading-6 text-slate-400">Manage property listings and enquiries for ₦1,500 / 30 days.</span></span>
          <ArrowRight className="size-5 shrink-0 text-cyan-300 transition group-hover:translate-x-1" />
        </Link>
      </section>

      <section className="grid gap-4 border-t border-cyan-300/10 pt-8 sm:grid-cols-3">
        <div className="glass-panel p-5"><span className="grid size-11 place-items-center rounded-xl bg-cyan-400/10 text-cyan-200"><Search className="size-5" /></span><h2 className="mt-4 text-lg font-bold text-slate-100">Find what you need</h2><p className="mt-2 text-sm leading-6 text-slate-400">Search products and accommodation with clear details and useful filters.</p></div>
        <div className="glass-panel p-5"><span className="grid size-11 place-items-center rounded-xl bg-blue-400/10 text-blue-200"><ShieldCheck className="size-5" /></span><h2 className="mt-4 text-lg font-bold text-slate-100">Pay with confidence</h2><p className="mt-2 text-sm leading-6 text-slate-400">Payments go through secure Paystack checkout, with order updates on the platform.</p></div>
        <div className="glass-panel p-5"><span className="grid size-11 place-items-center rounded-xl bg-violet-400/10 text-violet-200"><UserRoundCheck className="size-5" /></span><h2 className="mt-4 text-lg font-bold text-slate-100">Get clear updates</h2><p className="mt-2 text-sm leading-6 text-slate-400">Follow order updates, send property enquiries and request accommodation viewings.</p></div>
      </section>
    </div>
  );
}
