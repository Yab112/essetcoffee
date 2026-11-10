import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CoffeeEditor } from "@/components/admin/coffee-editor";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { adminGetCoffee, adminListOrigins } from "@/lib/data/admin-content";
import { waitingChange } from "@/lib/data/waiting";
import { uploadsEnabled } from "@/server/content-actions";
import { FormSkeleton } from "@/components/admin/skeletons";
import { siteUrl } from "@/lib/site-url";

export const metadata = { title: "Edit coffee" };

export default function EditCoffeePage({ params }: PageProps<"/admin/coffees/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Coffee" crumbs={[{ label: "Coffees", href: "/admin/coffees" }]} />
          <PageBody>
            <FormSkeleton sections={4} />
          </PageBody>
        </>
      }
    >
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [coffee, origins, uploads, waiting] = await Promise.all([adminGetCoffee(id), adminListOrigins(), uploadsEnabled(), waitingChange(`coffee:${id}`)]);
  if (!coffee) notFound();
  return (
    <>
      <PageHeader title={coffee.name.en ?? coffee.lotCode} description={coffee.lotCode} crumbs={[{ label: "Coffees", href: "/admin/coffees" }]}>
        <Button variant="outline" size="sm" asChild>
          <a href={siteUrl(`/en/coffees/${coffee.slug}`)} target="_blank" rel="noreferrer">
            View on site ↗
          </a>
        </Button>
      </PageHeader>
      <PageBody>
        <CoffeeEditor coffee={coffee} origins={origins} uploads={uploads} waiting={waiting} />
      </PageBody>
    </>
  );
}
