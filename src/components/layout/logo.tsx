import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2.5", className)} aria-label={`${siteConfig.name} home`}>
      {/* Official ABSU crest */}
      <Image src="/absu-logo.png" alt="" width={32} height={40} priority className="h-9 w-auto shrink-0" />
      <span className={cn("text-[17px] font-extrabold uppercase tracking-[0.06em] leading-none", light ? "text-white" : "text-brand-900")}>
        ABSU Trade
      </span>
    </Link>
  );
}
