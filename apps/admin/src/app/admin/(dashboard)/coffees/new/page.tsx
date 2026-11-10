import { Suspense } from "react";
import { CoffeeEditor } from "@/components/admin/coffee-editor";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { adminListOrigins } from "@/lib/data/admin-content";
import { uploadsEnabled } from "@/server/content-actions";
import { FormSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "New coffee" };

export default function NewCoffeePage() {
  return (
    <>
      <PageHeader title="New coffee" crumbs={[{ label: "Coffees", href: "/admin/coffees" }]} />
      <PageBody>
        <Suspense fallback={<FormSkeleton sections={4} />}>
          <Editor />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Editor() {
  const [origins, uploads] = await Promise.all([adminListOrigins(), uploadsEnabled()]);
  return <CoffeeEditor origins={origins} uploads={uploads} />;
}
