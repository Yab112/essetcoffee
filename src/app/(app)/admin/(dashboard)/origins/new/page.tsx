import { Suspense } from "react";
import { OriginEditor } from "@/components/admin/origin-editor";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { uploadsEnabled } from "@/server/content-actions";

export const metadata = { title: "New origin" };

export default function NewPage() {
  return (
    <>
      <PageHeader title="New origin" crumbs={[{ label: "Origins", href: "/admin/origins" }]} />
      <PageBody>
        <Suspense fallback={<Skeleton className="h-[36rem] w-full" />}>
          <Editor />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Editor() {
  const uploads = await uploadsEnabled();
  return <OriginEditor uploads={uploads} />;
}
