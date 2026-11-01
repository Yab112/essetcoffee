import { Suspense } from "react";
import { PostEditor } from "@/components/admin/post-editor";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { uploadsEnabled } from "@/server/content-actions";

export const metadata = { title: "New post" };

export default function NewPage() {
  return (
    <>
      <PageHeader title="New post" crumbs={[{ label: "Journal", href: "/admin/journal" }]} />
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
  return <PostEditor uploads={uploads} />;
}
