import Link from "next/link";
import { MapPin, Home, ArrowRight, PackageSearch } from "lucide-react";
import { CategoryChips } from "@/components/product/category-nav";
import { ProductFilters, type FilterValues } from "@/components/product/product-filters";
import { ProductGrid } from "@/components/product/product-grid";
import { EmptyState } from "@/components/ui/feedback";
import { LinkButton } from "@/components/ui/button";
import { PRODUCT_CONDITIONS } from "@/config/site";
import { listCategories } from "@/lib/data/categories";
import { listProducts, type ProductQuery, type ProductSort } from "@/lib/data/products";
import { first, formatNaira, sanitizeSearch } from "@/lib/utils";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ProductCondition } from "@/types";

type SearchParams = Record<string, string | string[] | undefined>;

function parseNumber(v: string | undefined): number | undefined {
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export function parseListingParams(sp: SearchParams): { query: ProductQuery; values: FilterValues } {
  const conditionRaw = first(sp.condition);
  const condition = PRODUCT_CONDITIONS.some((c) => c.value === conditionRaw) ? (conditionRaw as ProductCondition) : undefined;
  const sortRaw = first(sp.sort);
  const sort: ProductSort = sortRaw === "price_asc" || sortRaw === "price_desc" ? sortRaw : "newest";

  const values: FilterValues = {
    q: first(sp.q)?.slice(0, 80),
    category: first(sp.category),
    min: first(sp.min),
    max: first(sp.max),
    condition,
    campus_area: first(sp.campus_area),
    hostel_name: first(sp.hostel_name)?.slice(0,100),
    academic_department: first(sp.academic_department)?.slice(0,100),
    academic_level: first(sp.academic_level),
    course_code: first(sp.course_code)?.slice(0,30),
    sort: sort === "newest" ? undefined : sort,
  };

  return {
    values,
    query: {
      q: values.q,
      categoryId: values.category,
      minPrice: parseNumber(values.min),
      maxPrice: parseNumber(values.max),
      condition,
      campusArea: values.campus_area,
      hostelName: values.hostel_name,
      academicDepartment: values.academic_department,
      academicLevel: values.academic_level,
      courseCode: values.course_code,
      sort,
      page: 1,
      pageSize: 1000,
    },
  };
}

type AccommodationCard = {
  id: string;
  title: string;
  campus: string;
  neighbourhood: string;
  listing_type: string;
  rent_amount: number;
  payment_period: string;
  image_paths: string[] | null;
};

const campusLabels: Record<string, string> = { uturu: "Uturu", aba: "Aba", umuahia: "Umuahia" };
const accommodationLabels: Record<string, string> = {
  full_lodge: "Lodge / apartment",
  single_room: "Single room",
  bed_space: "Bed space",
  roommate_request: "Roommate request",
};

async function AccommodationListings({ search }: { search?: string }) {
  const supabase = await createClient();
  let request = supabase
    .from("accommodation_listings")
    .select("id,title,campus,neighbourhood,listing_type,rent_amount,payment_period,image_paths")
    .eq("status", "approved")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(8);

  const term = sanitizeSearch(search ?? "");
  if (term) request = request.or(`title.ilike.%${term}%,description.ilike.%${term}%,neighbourhood.ilike.%${term}%`);

  const { data, error } = await request;
  if (error) {
    console.error("[marketplace] accommodation listings failed:", error.message);
    return null;
  }
  const listings = (data ?? []) as AccommodationCard[];
  if (!listings.length) return null;

  const paths = listings.flatMap((item) => item.image_paths ?? []).filter(Boolean);
  const imageByPath = new Map<string, string>();
  if (paths.length) {
    const admin = createAdminClient();
    const { data: signed } = await admin.storage.from("accommodation-images").createSignedUrls(paths, 3600);
    for (const item of signed ?? []) {
      if (item.path && item.signedUrl) imageByPath.set(item.path, item.signedUrl);
    }
  }

  return (
    <section className="space-y-3 rounded-2xl border border-brand-200/70 bg-sage/40 p-3 sm:p-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-brand-700">Rooms, lodges & apartments</p>
          <h2 className="mt-1 text-lg font-semibold text-brand-950 sm:text-xl">Accommodation listings</h2>
          <p className="mt-1 text-xs text-stone-600 sm:text-sm">Browse properties directly here on ABSU Trade.</p>
        </div>
        <Link href="/accommodation" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand-800 sm:text-sm">
          View all <ArrowRight className="size-4" />
        </Link>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {listings.map((item) => {
          const image = item.image_paths?.[0] ? imageByPath.get(item.image_paths[0]) : undefined;
          const period = item.payment_period === "yearly" ? "year" : item.payment_period === "semester" ? "semester" : item.payment_period === "monthly" ? "month" : "one-time";
          return (
            <li key={item.id} className="min-w-0 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
              <Link href={`/accommodation/${item.id}`} className="block h-full">
                <div className="relative aspect-[4/3] overflow-hidden bg-stone-100">
                  {image ? <img src={image} alt={item.title} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center"><Home className="size-9 text-stone-300" /></div>}
                  <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-1 text-[10px] font-semibold text-brand-900 shadow-sm">{accommodationLabels[item.listing_type] ?? "Accommodation"}</span>
                </div>
                <div className="p-3">
                  <p className="line-clamp-2 min-h-10 text-sm font-semibold text-stone-900">{item.title}</p>
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-stone-500"><MapPin className="size-3 shrink-0" />{item.neighbourhood}, {campusLabels[item.campus] ?? item.campus}</p>
                  <p className="mt-2 text-sm font-bold text-brand-900">{formatNaira(Number(item.rent_amount))}<span className="ml-1 text-[10px] font-normal text-stone-500">/{period}</span></p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Filter bar + complete results grid, shared by marketplace, search and category pages. */
export async function Listing({
  basePath,
  searchParams,
  lockedCategoryId,
}: {
  basePath: string;
  searchParams: SearchParams;
  lockedCategoryId?: string;
}) {
  const { query, values } = parseListingParams(searchParams);
  if (lockedCategoryId) query.categoryId = lockedCategoryId;

  const [categories, { products }] = await Promise.all([listCategories(), listProducts(query)]);
  const hasFilters = Boolean(values.q || values.category || values.min || values.max || values.condition || values.campus_area || values.hostel_name || values.academic_department || values.academic_level || values.course_code);
  const showAccommodation = basePath === "/marketplace" && !lockedCategoryId && !values.category;

  return (
    <div className="space-y-4 sm:space-y-6">
      <CategoryChips categories={categories} activeId={lockedCategoryId ?? values.category} />
      <ProductFilters action={basePath} categories={categories} values={values} lockedCategory={Boolean(lockedCategoryId)} />

      {showAccommodation ? <AccommodationListings search={values.q} /> : null}

      {products.length > 0 ? (
        <ProductGrid products={products} />
      ) : (
        <EmptyState
          icon={<PackageSearch className="size-10" aria-hidden />}
          title={hasFilters ? "Nothing matches your search" : "No products yet"}
          description={
            hasFilters
              ? "Try a different word, widen the price range or clear the filters."
              : "Be the first to list something. Verified ABSU students can become sellers in minutes."
          }
          action={
            hasFilters ? (
              <LinkButton href={basePath} variant="outline">Clear filters</LinkButton>
            ) : (
              <LinkButton href="/seller/apply">Become a seller</LinkButton>
            )
          }
        />
      )}
    </div>
  );
}
