import { Suspense } from "react";
import { CategoryManager } from "@/components/admin/category-manager";
import { amFor } from "@/components/admin/content-bits";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { listCategories } from "@/lib/data/feedback";
import { TableSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <>
      <PageHeader title="Categories" am={amFor("/admin/categories")} description="Group guest feedback so the right team can follow up." />
      <PageBody>
        <Suspense fallback={<TableSkeleton rows={8} cols={4} />}>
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
