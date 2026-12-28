import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Store } from "lucide-react";
import { ProductGrid } from "@/components/product/product-grid";
import { listProducts } from "@/lib/data/products";
import { createAdminClient } from "@/lib/supabase/admin";
import { getRoles, requireUser } from "@/lib/auth";

type Params = Promise<{ id: string }>;

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Private seller workspace", robots: { index: false, follow: false } };
}

/** Storefront preview is private to the seller and admins; buyers never browse seller profiles. */
export default async function StorefrontPage({ params }: { params: Params }) {
  const { id } = await params;
  const user = await requireUser("/store/" + id);
  const roles = await getRoles(user.id);
  if (user.id !== id && !roles.includes("admin")) notFound();

  const admin = createAdminClient();
  const { data: seller } = await admin.from("profiles").select("id,full_name,avatar_url,bio,created_at").eq("id", id).maybeSingle();
  if (!seller) notFound();
  const { products, total } = await listProducts({ sellerId: id, pageSize: 24 });

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <Link href="/seller" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-stone-600 hover:text-stone-950"><ArrowLeft className="size-4" /> Back to seller dashboard</Link>
      <section className="overflow-hidden rounded-[1.75rem] border border-stone-200 bg-white">
        <div className="h-24 bg-[#171717] sm:h-32" />
        <div className="px-5 pb-6 sm:px-8">
          <div className="-mt-10 flex flex-col gap-4 sm:-mt-12 sm:flex-row sm:items-end">
            <div className="grid size-20 shrink-0 place-items-center rounded-[1.5rem] border-4 border-white bg-stone-100 font-display text-2xl font-extrabold text-stone-800 shadow-sm sm:size-24">{seller.full_name?.slice(0,1)?.toUpperCase() ?? "S"}</div>
            <div className="min-w-0 flex-1 pt-1"><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-700">Private storefront preview</p><h1 className="mt-1 font-display text-2xl font-extrabold text-stone-950">{seller.full_name ?? "Seller"}</h1></div>
            <div className="inline-flex items-center gap-2 rounded-xl bg-stone-100 px-3 py-2 text-xs font-semibold text-stone-600"><Store className="size-4" /> {total} public listings</div>
          </div>
          {seller.bio ? <p className="mt-5 max-w-2xl text-sm leading-6 text-stone-600">{seller.bio}</p> : null}
        </div>
      </section>
      <section className="space-y-4"><h2 className="font-display text-2xl font-bold text-stone-950">Your available listings</h2>{products.length ? <ProductGrid products={products} /> : <p className="rounded-2xl border border-dashed border-stone-300 bg-stone-50 px-5 py-10 text-center text-sm text-stone-500">No approved products available.</p>}</section>
    </div>
  );
}
