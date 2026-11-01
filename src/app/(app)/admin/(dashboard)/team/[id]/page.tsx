import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TeamEditor } from "@/components/admin/team-editor";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { adminGetTeamMember } from "@/lib/data/admin-content";
import { waitingChange } from "@/lib/data/waiting";
import { uploadsEnabled } from "@/server/content-actions";

export const metadata = { title: "Edit team member" };

export default function EditPage({ params }: PageProps<"/admin/team/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Team" crumbs={[{ label: "Team", href: "/admin/team" }]} />
          <PageBody>
            <Skeleton className="h-[36rem] w-full" />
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
  const [row, uploads, waiting] = await Promise.all([adminGetTeamMember(id), uploadsEnabled(), waitingChange(`team:${id}`)]);
  if (!row) notFound();
  return (
    <>
      <PageHeader title={row.name} crumbs={[{ label: "Team", href: "/admin/team" }]}>
        <Button variant="outline" size="sm" asChild>
          <a href={"/en/about"} target="_blank" rel="noreferrer">
            View on site ↗
          </a>
        </Button>
      </PageHeader>
      <PageBody>
        <TeamEditor member={row} uploads={uploads} waiting={waiting} />
      </PageBody>
    </>
  );
}
