import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { EmptyCard, PublishedDot, Thumb } from "@/components/admin/content-bits";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { POST_KIND_LABELS } from "@/components/admin/post-editor";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { adminListPosts } from "@/lib/data/admin-content";

export const metadata = { title: "Journal" };

export default function JournalAdminPage() {
  return (
    <>
      <PageHeader title="Journal" description="Exhibitions, harvest updates and news on the website.">
        <Button asChild>
          <Link href="/admin/journal/new">
            <Plus /> New post
          </Link>
        </Button>
      </PageHeader>
      <PageBody>
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <PostTable />
        </Suspense>
      </PageBody>
    </>
  );
}

async function PostTable() {
  const rows = await adminListPosts();
  if (rows.length === 0)
    return <EmptyCard title="No posts yet" body="Share an exhibition or a harvest update." href="/admin/journal/new" cta="New post" />;
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 text-start font-medium">Post</th>
              <th className="px-4 py-2.5 text-start font-medium">Type</th>
              <th className="px-4 py-2.5 text-start font-medium">Location</th>
              <th className="px-4 py-2.5 text-start font-medium">Date</th>
              <th className="px-4 py-2.5 text-end font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((p) => (
              <tr key={p.id} className="hover:bg-muted/30">
                <td className="px-4 py-3">
                  <Link href={`/admin/journal/${p.id}`} className="flex items-center gap-3">
                    <Thumb src={p.cover} />
                    <span className="min-w-0">
                      <span className="block truncate font-medium hover:underline">{p.title.en ?? p.slug}</span>
                      <span className="block font-mono text-[11px] text-muted-foreground">/{p.slug}</span>
                    </span>
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <span className="rounded bg-secondary px-1.5 py-0.5 text-[11px] font-semibold text-secondary-foreground">{POST_KIND_LABELS[p.kind]}</span>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{p.location ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground tabular-nums">{p.eventDate ?? "—"}</td>
                <td className="px-4 py-3 text-end">
                  <PublishedDot on={p.published} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
