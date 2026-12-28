export const siteConfig = {
  name: "ABSU Trade",
  shortName: "ABSU Trade",
  description:
    "Shop products from campus sellers and find accommodation from verified Hux Agents around Abia State University (ABSU), Uturu.",
  url: "https://www.absutrade.com.ng",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "",
} as const;

/** Legacy seller membership settings retained only for historical compatibility. New sellers do not pay a membership fee. */
export const membership = {
  /** Historical free-slot limit; not used by the commission-only seller model. */
  freeSlotLimit: 50,
  /** Historical seller price; seller membership payments are disabled. */
  priceNaira: 850,
  priceKobo: 85_000,
  /** Historical duration; not used for new seller access. */
  periodDays: 30,
  /** Historical renewal window; not used for new seller access. */
  renewWindowDays: 7,
  currency: "NGN",
} as const;

export const sellerCommission = {
  rateBps: 1000,
  sellerShareBps: 9000,
  platformPercent: 10,
  sellerPercent: 90,
} as const;

export const huxAgentSubscription = {
  priceNaira: 1500,
  priceKobo: 150_000,
  periodDays: 30,
} as const;

export const STORAGE_BUCKET = "product-images";
export const MAX_IMAGES_PER_PRODUCT = 5;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB after compression
export const PAGE_SIZE = 12;

export const PRODUCT_CONDITIONS = [
  { value: "new", label: "Brand new" },
  { value: "like_new", label: "Like new" },
  { value: "used", label: "Used" },
] as const;

export const ORDER_STATUSES = ["pending", "confirmed", "completed", "cancelled"] as const;
export const PRODUCT_STATUSES = ["pending", "approved", "rejected", "sold", "archived"] as const;
