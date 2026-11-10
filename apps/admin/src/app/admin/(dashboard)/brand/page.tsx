import Link from "next/link";
import { Suspense } from "react";
import { BrandFields } from "@/components/admin/brand-form";
import { ContentForm, LocalizedField, Section } from "@/components/admin/form-kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { pendingByTarget } from "@/lib/access/approvals";
import { requireStaff } from "@/lib/access/staff";
import { getBrand } from "@/lib/content/brand";
import { getCopyOverrides } from "@/lib/content/copy";
import { getBaseDictionary, LOCALES, type Localized } from "@/lib/i18n";
import { uploadsEnabled } from "@/server/content-actions";
import { saveBrand, saveCopy } from "@/server/site-content-actions";

export const metadata = { title: "Brand" };

// One place for the business name and the logo. The name is stored as the
// "meta" page text (so the website, search results and this admin all read the
// same value); the logo is its own setting. Each form asks for approval on its own.

const META_FIELDS = [
  { key: "siteName", label: "Business name", hint: "Shown in the browser tab, in search results, in this admin and in staff emails." },
  { key: "tagline", label: "Tagline", hint: "A few words after the name in search results." },
  { key: "description", label: "Search description", hint: "One or two sentences search engines show under the name.", long: true },
] as const;

export default function BrandPage() {
  return (
    <>
      <PageHeader
        title="Brand"
        am="መለያ"
        description="Your business name and logo, as they appear on the website, in search results and in this admin."
      />
      <Suspense fallback={<BrandSkeleton />}>
        <BrandEditor />
      </Suspense>
    </>
  );
}

async function BrandEditor() {
  const staff = await requireStaff("content.view");
  const [brand, uploads, waiting, overrides, ...bases] = await Promise.all([
    getBrand(),
    uploadsEnabled(),
    pendingByTarget("site:"),
    getCopyOverrides(),
    ...LOCALES.map((l) => getBaseDictionary(l)),
  ]);
  const meta = overrides.meta ?? {};
  const value = (key: (typeof META_FIELDS)[number]["key"]) =>
    Object.fromEntries(LOCALES.map((l, i) => [l, meta[key]?.[l] ?? bases[i].meta[key] ?? ""])) as Localized;
  const wait = (target: string) => {
    const w = waiting.get(target);
    return w ? { id: w.id, by: w.requestedByName, at: String(w.createdAt), mine: w.requestedById === staff.id } : null;
  };

  return (
    <PageBody className="space-y-10">
      <ContentForm
        action={saveCopy.bind(null, "meta")}
        listHref="/admin"
        waiting={wait("site:copy.meta")}
        aside={
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            This is the same text as{" "}
            <Link href="/admin/pages/meta" className="font-medium text-primary hover:underline">
              Page text → Site name &amp; search
            </Link>
            . Changing it here changes it there.
          </p>
        }
      >
        <Section title="Name" description="Write it the way customers should see it. Other languages fall back to English when left empty.">
          {META_FIELDS.map((f) => (
            <LocalizedField
              key={f.key}
              name={f.key}
              label={f.label}
              hint={f.hint}
              value={value(f.key)}
              multiline={"long" in f && f.long}
              rows={3}
            />
          ))}
        </Section>
      </ContentForm>

      <ContentForm action={saveBrand} listHref="/admin" waiting={wait("site:brand")}>
        <Section title="Logo" description="Shown in the website header and footer, on sign-in screens and at the top of this admin.">
          <BrandFields initial={brand} uploads={uploads} />
        </Section>
      </ContentForm>
    </PageBody>
  );
}

function BrandSkeleton() {
  return (
    <PageBody className="space-y-10">
      {[0, 1].map((i) => (
        <div key={i} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Skeleton className="h-80" />
          <Skeleton className="h-40" />
        </div>
      ))}
    </PageBody>
  );
}
