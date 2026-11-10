import { Suspense } from "react";
import { TeamEditor } from "@/components/admin/team-editor";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { uploadsEnabled } from "@/server/content-actions";
import { FormSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "New team member" };

export default function NewPage() {
  return (
    <>
      <PageHeader title="New team member" crumbs={[{ label: "Team", href: "/admin/team" }]} />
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
  return <TeamEditor uploads={uploads} />;
}
