import { Suspense } from "react";
import { CategoryManager } from "@/components/admin/category-manager";
import { PageHeader } from "@/components/admin/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { listCategories } from "@/lib/data/feedback";

export default function CategoriesPage() {
  return (
    <>
      <PageHeader title="Categories" />
      <div className="mx-auto w-full max-w-4xl flex-1 p-4 md:p-6">
        <Suspense
          fallback={
            <div className="grid gap-3 sm:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-24 rounded-xl" />
              ))}
            </div>
          }
        >
          <Categories />
        </Suspense>
      </div>
    </>
  );
}

async function Categories() {
  const categories = await listCategories();
  return <CategoryManager categories={categories} />;
}
