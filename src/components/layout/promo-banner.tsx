import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { promoBannerCampaign, promoBannerEnabled } from "@/flags";

const campaigns = {
  "marketplace-awareness": {
    title: "ABSU Trade brings campus buying and selling together.",
    action: "Explore marketplace",
    href: "/marketplace",
  },
  "seller-recruitment": {
    title: "Got something to sell? Put it in front of students across ABSU.",
    action: "Start selling",
    href: "/seller/apply",
  },
  "seasonal-promotion": {
    title: "Campus deals are waiting. Discover special offers around ABSU.",
    action: "Discover deals",
    href: "/marketplace",
  },
} as const;

type Campaign = keyof typeof campaigns;

export async function PromoBanner() {
  const [enabled, selectedCampaign] = await Promise.all([
    promoBannerEnabled(),
    promoBannerCampaign(),
  ]);

  if (!enabled) return null;

  const campaign: Campaign = selectedCampaign in campaigns
    ? (selectedCampaign as Campaign)
    : "marketplace-awareness";
  const content = campaigns[campaign];

  return (
    <Link
      href={content.href}
      aria-label={`${content.title} ${content.action}`}
      className="group block bg-gold-400 text-brand-950 transition hover:bg-gold-300"
    >
      <aside aria-label="ABSU Trade promotion" className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-3 text-center sm:flex-row sm:gap-4 sm:px-6 sm:py-3">
        <p className="text-xs font-bold sm:text-sm">{content.title}</p>
        <span className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full bg-brand-950 px-3.5 py-1.5 text-xs font-bold text-white transition group-hover:bg-brand-900">
          {content.action} <ArrowRight className="size-3.5" aria-hidden />
        </span>
      </aside>
    </Link>
  );
}
