import type { Metadata } from "next";
import { ProductForm } from "@/components/dashboard/product-form";
import { Card, PageHeader } from "@/components/ui/card";
import { Alert } from "@/components/ui/feedback";
import { requireUser } from "@/lib/auth";
import { listCategories } from "@/lib/data/categories";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage() {
  const user = await requireUser("/seller/products/new");
  const categories = await listCategories();

  return (
    <>
      <PageHeader title="Add a product" description="Good photos and an honest description sell faster." />
      {categories.length === 0 ? (
        <Alert tone="warning" title="No categories yet">An administrator needs to create categories before products can be listed.</Alert>
      ) : (
        <Card>
          <ProductForm userId={user.id} categories={categories} />
        </Card>
      )}
    </>
  );
}
