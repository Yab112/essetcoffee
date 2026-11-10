import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PostEditor } from "@/components/admin/post-editor";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { adminGetPost } from "@/lib/data/admin-content";
import { waitingChange } from "@/lib/data/waiting";
import { uploadsEnabled } from "@/server/content-actions";
import { FormSkeleton } from "@/components/admin/skeletons";
import { siteUrl } from "@/lib/site-url";

export const metadata = { title: "Edit post" };

export default function EditPage({ params }: PageProps<"/admin/journal/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Journal" crumbs={[{ label: "Journal", href: "/admin/journal" }]} />
          <PageBody>
            <FormSkeleton sections={2} />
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
  const [row, uploads, waiting] = await Promise.all([adminGetPost(id), uploadsEnabled(), waitingChange(`post:${id}`)]);
  if (!row) notFound();
  return (
    <>
      <PageHeader title={row.title.en ?? row.slug} crumbs={[{ label: "Journal", href: "/admin/journal" }]}>
        <Button variant="outline" size="sm" asChild>
          <a href={siteUrl(`/en/journal/${row.slug}`)} target="_blank" rel="noreferrer">
            View on site ↗
          </a>
        </Button>
      </PageHeader>
      <PageBody>
        <PostEditor post={row} uploads={uploads} waiting={waiting} />
      </PageBody>
    </>
  );
}
