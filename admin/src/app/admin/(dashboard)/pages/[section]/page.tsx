import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ContentForm, LocalizedField, Section } from "@/components/admin/form-kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { pendingByTarget } from "@/lib/access/approvals";
import { requireStaff } from "@/lib/access/staff";
import { COPY_SECTIONS, flattenSection, getCopyOverrides } from "@/lib/content/copy";
import { getBaseDictionary, LOCALES, type Locale, type Localized } from "@/lib/i18n";
import { saveCopy } from "@/server/site-content-actions";
import { FormSkeleton, HeaderSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "Page text" };

const GROUP_NAMES: Record<string, string> = {
  hero: "Hero",
  facts: "Facts band",
  intro: "Family business",
  offer: "This season’s lots",
  origins: "Regions",
  journey: "From cherry to container",
  calendar: "Harvest calendar",
  calendarRows: "Harvest calendar rows",
  markets: "Where our coffee goes",
  map: "Map",
  roasted: "Roastery",
  journal: "Journal",
  cta: "Call to action",
}

const words = (k: string) => k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
/** "journey.0.title" → "Item 1 · Title" (the group name is shown above). */
const fieldLabel = (rest: string[]) => rest.map((p) => (/^\d+$/.test(p) ? `Item ${Number(p) + 1}` : words(p))).join(" · ") || "Text";

export default function CopySectionPage({ params }: PageProps<"/admin/pages/[section]">) {
  return (
    <Suspense fallback={<><HeaderSkeleton back /><PageBody><FormSkeleton sections={3} /></PageBody></>}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: { params: PageProps<"/admin/pages/[section]">["params"] }) {
  const { section } = await params;
  const meta = COPY_SECTIONS.find((s) => s.key === section);
  if (!meta) notFound();
  const staff = await requireStaff("content.view");
  const [overrides, waitingMap, ...bases] = await Promise.all([getCopyOverrides(), pendingByTarget(`site:copy.${section}`), ...LOCALES.map((l) => getBaseDictionary(l))]);
  const base = Object.fromEntries(
    LOCALES.map((l, i) => [l, new Map(flattenSection((bases[i] as unknown as Record<string, unknown>)[section]))]),
  ) as Record<Locale, Map<string, string>>;
  const mine = overrides[section] ?? {};

  // Group fields by their first part ("heroTitle" alone, "journey.*" together).
  const groups = new Map<string, { path: string; label: string; value: Localized; edited: boolean; long: boolean }[]>();
  for (const [path, enText] of base.en) {
    const [head, ...rest] = path.split(".");
    // Group by the first word: heroTitle, heroBody → "Hero"; journey.0.title → "Journey".
    const group = rest.length ? head : (head.match(/^[a-z]+/)?.[0] ?? head);
    const value = Object.fromEntries(LOCALES.map((l) => [l, mine[path]?.[l] ?? base[l].get(path) ?? ""])) as Localized;
    const list = groups.get(group) ?? [];
    list.push({ path, label: rest.length ? fieldLabel(rest) : words(head), value, edited: !!mine[path], long: enText.length > 70 });
    groups.set(group, list);
  }

  const w = waitingMap.get(`site:copy.${section}`);
  return (
    <>
      <PageHeader title={meta.label} am={meta.am} description={meta.hint} crumbs={[{ label: "Page text", href: "/admin/pages" }]} />
      <PageBody>
        <ContentForm
          action={saveCopy.bind(null, section)}
          listHref="/admin/pages"
          waiting={w ? { id: w.id, by: w.requestedByName, at: String(w.createdAt), mine: w.requestedById === staff.id } : null}
          aside={
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Each text starts with its current wording. Switch languages with the EN / AR / ZH / AM tabs. If you change the English, check the other languages too.
              Words in *asterisks* show in italics in headlines.
            </p>
          }
        >
          {[...groups].map(([group, fields]) => (
            <Section key={group} title={GROUP_NAMES[group] ?? words(group)} description={fields.some((f) => f.edited) ? "Includes customised text" : undefined}>
              {fields.map((f) => (
                <LocalizedField
                  key={f.path}
                  name={f.path}
                  label={`${f.label}${f.edited ? " · customised" : ""}`}
                  value={f.value}
                  multiline={f.long}
                  hint="Leave a language empty to keep its original wording."
                  rows={Math.min(8, Math.ceil(f.value.en!.length / 90) + 1)}
                />
              ))}
            </Section>
          ))}
        </ContentForm>
      </PageBody>
    </>
  );
}
