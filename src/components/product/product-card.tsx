import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ImageOff, MapPin, CalendarCheck } from "lucide-react";
import { SaveButton } from "@/components/product/save-button";
import { PRODUCT_CONDITIONS } from "@/config/site";
import { formatNaira, publicImageUrl, sanitizePublicListingText } from "@/lib/utils";
import type { Product } from "@/types";

export function conditionLabel(value: string) {
  return PRODUCT_CONDITIONS.find((c) => c.value === value)?.label ?? value;
}

export function ProductCard({ product, saved, signedIn }: { product: Product; saved: boolean; signedIn: boolean }) {
  const cover = publicImageUrl(product.product_images?.[0]?.path);
  const isService = product.categories?.slug === "services";

  return (
    <article className="relative flex h-full flex-col">
      <Link
        href={`/product/${product.id}`}
        className="glass-panel group flex flex-1 flex-col overflow-hidden p-2.5 active:scale-[0.985]"
      >
        <div className="relative aspect-square overflow-hidden rounded-xl border border-white/5 bg-slate-800/70">
          {cover ? (
            <Image src={cover} alt={sanitizePublicListingText(product.title)} fill sizes="(min-width:1024px) 22vw, (min-width:640px) 30vw, 46vw" className="object-cover transition duration-500 group-hover:scale-105" />
          ) : (
            <div className="grid h-full place-items-center text-slate-500"><ImageOff className="size-9" aria-hidden /></div>
          )}
          <span className="absolute bottom-2 left-2 rounded-lg border border-cyan-300/20 bg-slate-950/80 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 backdrop-blur">{isService ? "Service" : conditionLabel(product.condition)}</span>
        </div>
        <div className="flex flex-1 flex-col px-1.5 pb-1 pt-3">
          <h3 className="line-clamp-2 min-h-[2.8rem] font-sans text-sm font-semibold leading-snug text-slate-100">{sanitizePublicListingText(product.title)}</h3>
          {product.campus_area || product.hostel_name ? <p className="mt-1 truncate text-xs font-medium text-cyan-300">{[sanitizePublicListingText(product.campus_area), sanitizePublicListingText(product.hostel_name)].filter(Boolean).join(" · ")}</p> : null}
          {product.location ? <p className="mt-1 inline-flex items-center gap-1 truncate text-xs text-slate-400"><MapPin className="size-3.5 shrink-0" aria-hidden /><span className="truncate">{sanitizePublicListingText(product.location)}</span></p> : null}
          <div className="mt-auto flex items-end justify-between gap-2 border-t border-white/10 pt-3 mt-3">
            <p className="font-sans text-lg font-extrabold leading-none text-cyan-300">{formatNaira(product.price)}</p>
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-cyan-400/10 text-cyan-200 transition group-hover:bg-cyan-400 group-hover:text-slate-950"><ArrowUpRight className="size-5" aria-hidden /></span>
          </div>
        </div>
      </Link>
      {isService ? (
        <Link href={`/product/${product.id}#order`} className="cyber-button mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-bold transition">
          <CalendarCheck className="size-4" aria-hidden /> Book service
        </Link>
      ) : null}
      <div className="absolute right-4 top-4"><SaveButton productId={product.id} saved={saved} signedIn={signedIn} /></div>
    </article>
  );
}
