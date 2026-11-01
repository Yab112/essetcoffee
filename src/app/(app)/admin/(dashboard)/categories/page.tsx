import { Suspense } from "react";
import { CategoryManager } from "@/components/admin/category-manager";
import { amFor } from "@/components/admin/content-bits";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { listCategories } from "@/lib/data/feedback";

export const metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <>
      <PageHeader title="Categories" am={amFor("/admin/categories")} description="Group guest feedback so the right team can follow up." />
      <PageBody>
        <Suspense fallback={<Skeleton className="h-72 w-full" />}>
          <Categories />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Categories() {
  const categories = await listCategories();
  return <CategoryManager categories={categories} />;
}
