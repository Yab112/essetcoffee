import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OriginEditor } from "@/components/admin/origin-editor";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { adminGetOrigin } from "@/lib/data/admin-content";
import { waitingChange } from "@/lib/data/waiting";
import { uploadsEnabled } from "@/server/content-actions";
import { FormSkeleton } from "@/components/admin/skeletons";
import { siteUrl } from "@/lib/site-url";

export const metadata = { title: "Edit origin" };

export default function EditPage({ params }: PageProps<"/admin/origins/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Origins" crumbs={[{ label: "Origins", href: "/admin/origins" }]} />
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
  const [row, uploads, waiting] = await Promise.all([adminGetOrigin(id), uploadsEnabled(), waitingChange(`origin:${id}`)]);
  if (!row) notFound();
  return (
    <>
      <PageHeader title={row.name.en ?? row.slug} crumbs={[{ label: "Origins", href: "/admin/origins" }]}>
        <Button variant="outline" size="sm" asChild>
          <a href={siteUrl(`/en/origins/${row.slug}`)} target="_blank" rel="noreferrer">
            View on site ↗
          </a>
        </Button>
      </PageHeader>
      <PageBody>
        <OriginEditor origin={row} uploads={uploads} waiting={waiting} />
      </PageBody>
    </>
  );
}
