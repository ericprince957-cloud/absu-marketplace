import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { sanitizeSearch } from "@/lib/utils";

export const campusNames: Record<string, string> = { uturu: "Uturu", aba: "Aba", umuahia: "Umuahia" };
export const listingTypeNames: Record<string, string> = {
  full_lodge: "Full lodge / apartment",
  single_room: "Single room",
  bed_space: "Bed space",
  roommate_request: "Roommate request",
};
export const periodNames: Record<string, string> = { yearly: "year", semester: "semester", monthly: "month", one_time: "one-time" };

export interface AccommodationSummary {
  id: string;
  title: string;
  campus: string;
  neighbourhood: string;
  listing_type: string;
  rent_amount: number;
  payment_period: string;
  image_paths: string[] | null;
  coverUrl?: string;
}

/** Short-lived links for the private photo bucket. */
export async function signAccommodationImages(paths: string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  if (!paths.length) return urls;
  const { data } = await createAdminClient().storage.from("accommodation-images").createSignedUrls(paths, 3600);
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  }
  return urls;
}

export async function listAccommodation(
  filters: { campus?: string; type?: string; max?: number; period?: string; area?: string; search?: string; limit?: number } = {},
): Promise<AccommodationSummary[]> {
  const supabase = await createClient();
  let query = supabase
    .from("accommodation_listings")
    .select("id,title,campus,neighbourhood,listing_type,rent_amount,payment_period,image_paths")
    .eq("status", "approved")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(filters.limit ?? 60);
  if (filters.campus && filters.campus in campusNames) query = query.eq("campus", filters.campus);
  if (filters.type && filters.type in listingTypeNames) query = query.eq("listing_type", filters.type);
  if (filters.period && filters.period in periodNames) query = query.eq("payment_period", filters.period);
  if (filters.max && filters.max > 0 && Number.isFinite(filters.max)) query = query.lte("rent_amount", filters.max);
  const area = sanitizeSearch(filters.area ?? "");
  if (area) query = query.ilike("neighbourhood", `%${area}%`);
  const term = sanitizeSearch(filters.search ?? "");
  if (term) query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%,neighbourhood.ilike.%${term}%`);

  const { data, error } = await query;
  if (error) {
    console.error("[accommodation] listings failed:", error.message);
    return [];
  }
  const listings = (data ?? []) as AccommodationSummary[];
  const urls = await signAccommodationImages(listings.flatMap((l) => l.image_paths?.slice(0, 1) ?? []));
  return listings.map((l) => ({ ...l, coverUrl: l.image_paths?.[0] ? urls.get(l.image_paths[0]) : undefined }));
}
