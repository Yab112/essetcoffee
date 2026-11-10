import { Suspense } from "react";
import { OriginEditor } from "@/components/admin/origin-editor";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { uploadsEnabled } from "@/server/content-actions";
import { FormSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "New origin" };

export default function NewPage() {
  return (
    <>
      <PageHeader title="New origin" crumbs={[{ label: "Origins", href: "/admin/origins" }]} />
      <PageBody>
        <Suspense fallback={<FormSkeleton sections={3} />}>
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
