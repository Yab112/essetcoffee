import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { pendingByTarget } from "@/lib/access/approvals";
import { requireStaff } from "@/lib/access/staff";
import { COPY_SECTIONS, flattenSection, getCopyOverrides } from "@/lib/content/copy";
import { getBaseDictionary } from "@/lib/i18n";
import { TableSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "Page text" };

export default function PagesIndex() {
  return (
    <>
      <PageHeader
        title="Page text"
        am="የገጽ ጽሑፍ"
        description="Every text on the website, in all four languages. Edit a section and send it for approval; anything you don’t change keeps its original wording."
      />
      <Suspense fallback={<PageBody><TableSkeleton rows={13} cols={3} caption={false} /></PageBody>}>
        <Sections />
      </Suspense>
    </>
  );
}

async function Sections() {
  await requireStaff("content.view");
  const [en, overrides, waiting] = await Promise.all([getBaseDictionary("en"), getCopyOverrides(), pendingByTarget("site:copy.")]);
  const edited = new Map(Object.entries(overrides).map(([section, fields]) => [section, Object.keys(fields).length]));
  return (
    <PageBody>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Section</th>
            <th>Texts</th>
            <th>Customised</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {COPY_SECTIONS.map((s) => (
            <tr key={s.key}>
              <td>
                <Link href={`/admin/pages/${s.key}`} className="font-medium text-primary hover:underline">
                  {s.label}
                </Link>
                <span className="text-muted-foreground"> · {s.am}</span>
                <span className="block text-[11px] text-muted-foreground">{s.hint}</span>
              </td>
              <td className="tabular-nums">{flattenSection((en as unknown as Record<string, unknown>)[s.key]).length}</td>
              <td className="tabular-nums">{edited.get(s.key) ?? 0}</td>
              <td className="text-end">{waiting.has(`site:copy.${s.key}`) && <StatusBadge tone="warning">Change waiting</StatusBadge>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </PageBody>
  );
}
