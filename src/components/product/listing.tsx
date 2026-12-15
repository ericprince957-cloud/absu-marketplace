import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { CategoryChips } from "@/components/product/category-nav";
import { ProductFilters, type FilterValues } from "@/components/product/product-filters";
import { ProductGrid } from "@/components/product/product-grid";
import { EmptyState } from "@/components/ui/feedback";
import { LinkButton } from "@/components/ui/button";
import { PRODUCT_CONDITIONS } from "@/config/site";
import { listCategories } from "@/lib/data/categories";
import { listProducts, type ProductQuery, type ProductSort } from "@/lib/data/products";
import { first } from "@/lib/utils";
import { AccommodationGrid } from "@/components/accommodation/accommodation-grid";
import { listAccommodation } from "@/lib/data/accommodation";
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

async function AccommodationListings({ search }: { search?: string }) {
  const listings = await listAccommodation({ search, limit: 6 });
  if (!listings.length) return null;

  return (
    <section aria-labelledby="market-accommodation" className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <h2 id="market-accommodation" className="text-lg font-bold text-stone-950">Find a place to stay</h2>
        <Link href="/accommodation" className="inline-flex min-h-10 shrink-0 items-center text-sm font-semibold text-brand-800">View all</Link>
      </div>
      <AccommodationGrid listings={listings} />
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
