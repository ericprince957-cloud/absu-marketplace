import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, ShieldCheck } from "lucide-react";
import { OrderForm } from "@/components/product/order-form";
import { conditionLabel } from "@/components/product/product-card";
import { ProductGallery } from "@/components/product/product-gallery";
import { SaveButton } from "@/components/product/save-button";
import { ReportSeller } from "@/components/product/report-seller";
import { ShareListingButton } from "@/components/product/share-listing-button";
import { RecentlyViewed } from "@/components/layout/recently-viewed";
import { Card } from "@/components/ui/card";
import { Alert, Badge } from "@/components/ui/feedback";
import { LinkButton } from "@/components/ui/button";
import { getUser } from "@/lib/auth";
import { getProduct, getSavedProductIds } from "@/lib/data/products";
import { formatDate, formatNaira, publicImageUrl, sanitizePublicListingText } from "@/lib/utils";
import { createAdminClient } from "@/lib/supabase/admin";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const product = await getProduct((await params).id);
  if (!product) return { title: "Product not found" };
  const image = publicImageUrl(product.product_images?.[0]?.path);
  const description = product.description.replace(/\s+/g, " ").trim().slice(0, 155);
  const isPublicListing = product.status === "approved" && product.quantity > 0;
  return {
    title: `${sanitizePublicListingText(product.title)} | ${formatNaira(product.price)}`,
    description,
    alternates: { canonical: `/product/${product.id}` },
    robots: {
      index: isPublicListing,
      follow: isPublicListing,
      googleBot: { index: isPublicListing, follow: isPublicListing },
    },
    openGraph: {
      title: product.title,
      description,
      url: `/product/${product.id}`,
      type: "website",
      images: image ? [image] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();

  const user = await getUser();
  const saved = user ? (await getSavedProductIds(user.id, [product.id])).has(product.id) : false;
  const admin = createAdminClient();
  const { data: payoutAccount } = await admin.from("seller_payout_accounts").select("status").eq("user_id", product.seller_id).maybeSingle();
  const sellerPayoutReady = payoutAccount?.status === "active";

  // Count a genuine product detail visit; the database excludes the seller and fires milestones.
  if (product.status === "approved" && product.quantity > 0) {
    const supabase = await import("@/lib/supabase/server").then((m) => m.createClient());
    const { error: viewError } = await supabase.rpc("record_product_view", { p_product_id: product.id });
    if (viewError) console.error("[product] record view failed:", viewError.message);
  }

  const publicTitle = sanitizePublicListingText(product.title);
  const publicDescription = sanitizePublicListingText(product.description);
  const publicLocation = sanitizePublicListingText(product.location);
  const publicHostelName = sanitizePublicListingText(product.hostel_name);
  const isOwner = user?.id === product.seller_id;
  const isLive = product.status === "approved" && product.quantity > 0;
  const images = (product.product_images ?? [])
    .map((i) => ({ id: i.id, url: publicImageUrl(i.path) }))
    .filter((i): i is { id: string; url: string } => Boolean(i.url));
  const cover = publicImageUrl(product.product_images?.[0]?.path);
  const productStructuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: publicTitle,
    description: product.description.replace(/\s+/g, " ").trim().slice(0, 5000),
    image: images.map((item) => item.url),
    sku: product.id,
    category: product.categories?.name,
    itemCondition: product.condition === "new"
      ? "https://schema.org/NewCondition"
      : product.condition === "like_new"
        ? "https://schema.org/UsedCondition"
        : "https://schema.org/UsedCondition",
    offers: {
      "@type": "Offer",
      url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.absutrade.com.ng"}/product/${product.id}`,
      priceCurrency: "NGN",
      price: product.price,
      availability: isLive ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: "ABSU Trade marketplace seller" },
    },
  };

  return (
    <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productStructuredData).replace(/</g, "\\u003c") }} />
    <div className="space-y-8 pb-24 lg:pb-6">
      <RecentlyViewed current={{ id: product.id, title: publicTitle, price: product.price, image: cover }} show={false} />
      <div className="grid gap-7 lg:grid-cols-[1.2fr_0.8fr] lg:gap-12">
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="mb-4 text-xs font-medium text-stone-500 sm:text-sm">
            <Link href="/marketplace" className="hover:text-brand-700">Marketplace</Link>
            {product.categories ? (
              <>
                {" / "}
                <Link href={`/category/${product.categories.slug}`} className="hover:text-brand-700">{product.categories.name}</Link>
              </>
            ) : null}
          </nav>
          <ProductGallery images={images} title={publicTitle} />

          <section className="glass-panel mt-8 p-5 sm:p-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500">About this listing</p>
            <h2 className="mt-2 text-xl font-bold text-stone-950">Product description</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-stone-700">{publicDescription}</p>
          </section>
        </div>

        <div className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          {product.status !== "approved" ? (
            <Alert tone="warning" title={`This listing is ${product.status}`}>
              Only you and administrators can see it. {product.moderation_note ? `Moderator note: ${product.moderation_note}` : ""}
            </Alert>
          ) : null}

          <div className="glass-panel p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500">Campus listing</p>
                <h1 className="mt-2 text-2xl font-extrabold leading-tight text-stone-950 sm:text-3xl">{publicTitle}</h1>
              </div>
              <div className="flex shrink-0 items-center gap-2"><ShareListingButton title={product.title} description={product.description.replace(/\s+/g, " ").trim().slice(0, 140)} /><SaveButton productId={product.id} saved={saved} signedIn={Boolean(user)} className="border border-stone-200" /></div>
            </div>
            <p className="mt-4 font-display text-3xl font-extrabold tracking-tight text-stone-950">{formatNaira(product.price)}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Badge tone="green">{conditionLabel(product.condition)}</Badge>
              <Badge tone={product.quantity > 0 ? "neutral" : "red"}>
                {product.quantity > 0 ? `${product.quantity} in stock` : "Sold out"}
              </Badge>
              {product.campus_area ? <Badge tone="neutral">{sanitizePublicListingText(product.campus_area)}</Badge> : null}
              {publicHostelName ? <Badge tone="neutral">{publicHostelName}</Badge> : null}
              {publicLocation ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1.5 text-xs font-medium text-stone-600">
                  <MapPin className="size-3.5" aria-hidden /> {publicLocation}
                </span>
              ) : null}
            </div>
            {product.course_code ? <p className="mt-3 text-sm font-semibold text-brand-800">{sanitizePublicListingText(product.course_code)} · {sanitizePublicListingText(product.academic_department)} · {sanitizePublicListingText(product.academic_level)}</p> : null}
            <p className="mt-3 text-xs text-stone-500">Listed {formatDate(product.created_at)}</p>
          </div>

          <Card className="space-y-2 p-4 sm:p-5">
            <div className="flex items-center gap-2 font-semibold text-stone-950">
              <ShieldCheck className="size-5 text-emerald-600" aria-hidden />
              Approved ABSU Trade seller
            </div>
            <p className="text-sm leading-6 text-stone-600">
              Seller identity and personal contact details are protected. Orders, updates and support stay within ABSU Trade.
            </p>
          </Card>

          <Card id="order" className="scroll-mt-20 space-y-4 p-4 sm:p-5">
            {isOwner ? (
              <>
                <p className="text-sm text-stone-700">This is your listing.</p>
                <LinkButton href={`/seller/products/${product.id}/edit`} variant="outline" className="w-full">Edit listing</LinkButton>
              </>
            ) : !isLive ? (
              <p className="text-sm text-stone-600">This product is not available to order right now.</p>
            ) : (
              <>
                <h2 className="font-semibold text-stone-950">Interested in this item?</h2>
                <p className="text-sm leading-6 text-stone-600">Complete secure Paystack checkout with your preferred pickup or delivery address. The seller receives the paid order in ABSU Trade, and updates stay in your account.</p>
                {isOwner && !sellerPayoutReady ? <p className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-200">Complete your payout setup before buyers can order this product. <Link href="/seller/settings/payouts" className="font-bold underline">Add bank details</Link></p> : !sellerPayoutReady ? <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">This seller is completing payout setup. Checkout will become available when their Paystack account is ready.</p> : user ? (
                  <div className="border-t border-stone-100 pt-4">
                    <p className="mb-2 text-sm font-medium text-stone-700">Place an order</p>
                    <OrderForm productId={product.id} maxQuantity={product.quantity} />
                  </div>
                ) : <Link href={"/login?next=" + encodeURIComponent("/product/" + product.id + "#order")} className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand-800 px-4 text-sm font-bold text-white">Log in to order</Link>}
              </>
            )}
          </Card>

          {!isOwner && user ? <ReportSeller sellerId={product.seller_id} productId={product.id} /> : null}

          <p className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-700 dark:text-amber-200">
            Safety tip: pay only through ABSU Trade checkout. Arrange handover details through the order workflow, inspect the item at handover and never pay outside the platform.
          </p>
        </div>
      </div>

      {isLive && !isOwner ? (
        <div className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 px-4 pt-3 shadow-[0_-12px_35px_rgba(0,0,0,.18)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-2xl items-center gap-3 pb-3">
            <div className="min-w-0">
              <p className="text-xs text-stone-500">Price</p>
              <p className="truncate font-sans text-xl font-bold leading-none text-brand-900">{formatNaira(product.price)}</p>
            </div>
            <a href="#order" className="cyber-button inline-flex h-12 flex-1 items-center justify-center rounded-full px-6 font-semibold transition active:scale-[0.98]">
              Place order
            </a>
          </div>
        </div>
      ) : null}
    </div>
    </>
  );
}
