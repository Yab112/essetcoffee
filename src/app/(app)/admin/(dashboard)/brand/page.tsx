import { Suspense } from "react";
import { BrandFields } from "@/components/admin/brand-form";
import { ContentForm, Section } from "@/components/admin/form-kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { pendingByTarget } from "@/lib/access/approvals";
import { requireStaff } from "@/lib/access/staff";
import { getBrand } from "@/lib/content/brand";
import { uploadsEnabled } from "@/server/content-actions";
import { saveBrand } from "@/server/site-content-actions";

export const metadata = { title: "Brand" };

export default function BrandPage() {
  return (
    <>
      <PageHeader title="Brand" am="መለያ" description="The logo in the website header and footer. The site name is under Page text → Site name & search." />
      <Suspense fallback={<PageBody><Skeleton className="h-96" /></PageBody>}>
        <BrandEditor />
      </Suspense>
    </>
  );
}

async function BrandEditor() {
  const staff = await requireStaff("content.view");
  const [brand, uploads, waiting] = await Promise.all([getBrand(), uploadsEnabled(), pendingByTarget("site:brand")]);
  const w = waiting.get("site:brand");
  return (
    <PageBody>
      <ContentForm
        action={saveBrand}
        listHref="/admin"
        waiting={w ? { id: w.id, by: w.requestedByName, at: String(w.createdAt), mine: w.requestedById === staff.id } : null}
      >
        <Section title="Logo">
          <BrandFields initial={brand} uploads={uploads} />
        </Section>
      </ContentForm>
    </PageBody>
  );
}
