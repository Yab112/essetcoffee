import Link from "next/link";
import { Suspense } from "react";
import { amFor, EmptyCard, PublishedDot, TableCaption, Thumb, WaitingBadge, WaitingNewNotice } from "@/components/admin/content-bits";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { POST_KIND_LABELS } from "@/components/admin/post-editor";
import { Button } from "@/components/ui/button";
import { adminListPosts } from "@/lib/data/admin-content";
import { waitingForList } from "@/lib/data/waiting";
import { TableSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "Journal" };

export default function JournalAdminPage() {
  return (
    <>
      <PageHeader title="Journal" am={amFor("/admin/journal")} description="Exhibitions, harvest updates and news on the website.">
        <Button asChild size="sm">
          <Link href="/admin/journal/new">New post</Link>
        </Button>
      </PageHeader>
      <PageBody>
        <Suspense fallback={<TableSkeleton rows={4} cols={5} thumb />}>
          <PostTable />
        </Suspense>
      </PageBody>
    </>
  );
}

async function PostTable() {
  const [rows, waiting] = await Promise.all([adminListPosts(), waitingForList("post")]);
  const notice = <WaitingNewNotice count={waiting.created} what={["post", "posts"]} />;
  if (rows.length === 0)
    return (
      <>
        {notice}
        <EmptyCard title="No posts yet" body="Share an exhibition or a harvest update." href="/admin/journal/new" cta="New post" />
      </>
    );
  return (
    <>
      {notice}
      <TableCaption>
        <span>
          {rows.length} {rows.length === 1 ? "post" : "posts"} · {rows.filter((r) => r.published).length} published
        </span>
      </TableCaption>
      <div className="overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Post</th>
              <th>Type</th>
              <th>Location</th>
              <th>Date</th>
              <th className="text-end">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link href={`/admin/journal/${p.id}`} className="group flex items-center gap-3">
                    <Thumb src={p.cover} />
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-primary group-hover:underline">{p.title.en ?? p.slug}</span>
                      <span className="block font-mono text-[11px] text-muted-foreground">/{p.slug}</span>
                    </span>
                  </Link>
                </td>
                <td>{POST_KIND_LABELS[p.kind]}</td>
                <td className="text-muted-foreground">{p.location ?? "—"}</td>
                <td className="text-muted-foreground tabular-nums">{p.eventDate ?? "—"}</td>
                <td className="text-end">
                  <span className="inline-flex flex-wrap justify-end gap-1">
                    <WaitingBadge kind={waiting.byId.get(p.id)} />
                    <PublishedDot on={p.published} />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
