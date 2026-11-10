import { Suspense } from "react";
import { ContentForm, ImagesField, Section, SwitchField, TextField } from "@/components/admin/form-kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { pendingByTarget } from "@/lib/access/approvals";
import { requireStaff } from "@/lib/access/staff";
import { getMedia, getMediaLists, MEDIA_SLOTS } from "@/lib/content/media";
import { uploadsEnabled } from "@/server/content-actions";
import { saveMedia } from "@/server/site-content-actions";
import { FormSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "Photos" };

export default function PhotosPage() {
  return (
    <>
      <PageHeader
        title="Photos"
        am="ፎቶዎች"
        description="Every fixed photo on the website, by page. Replace one by uploading; remove it to go back to the original. Coffee, region, journal and team photos are edited on those items."
      />
      <Suspense fallback={<PageBody><FormSkeleton sections={2} fields={2} /></PageBody>}>
        <Photos />
      </Suspense>
    </>
  );
}

async function Photos() {
  const staff = await requireStaff("content.view");
  const [media, lists, uploads, waiting] = await Promise.all([getMedia(), getMediaLists(), uploadsEnabled(), pendingByTarget("site:media")]);
  const pages = [...new Set(MEDIA_SLOTS.map((s) => s.page))];
  const w = waiting.get("site:media");
  return (
    <PageBody>
      <ContentForm
        action={saveMedia}
        listHref="/admin"
        waiting={w ? { id: w.id, by: w.requestedByName, at: String(w.createdAt), mine: w.requestedById === staff.id } : null}
        aside={<p className="text-[11px] leading-relaxed text-muted-foreground">Use landscape photos for heroes and banners (2400 px wide or more). Large photos are resized before upload.</p>}
      >
        {pages.map((page) => (
          <Section key={page} title={page}>
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {MEDIA_SLOTS.filter((s) => s.page === page).map((s) =>
                s.kind === "list" ? (
                  <div key={s.key} className="sm:col-span-2 xl:col-span-3">
                    <ImagesField name={s.key} label={s.label} hint={s.hint} value={lists[s.key] ?? []} max={s.max} uploads={uploads} />
                  </div>
                ) : s.kind === "toggle" ? (
                  <div key={s.key} className="rounded-md border p-4 sm:col-span-2 xl:col-span-3">
                    <SwitchField name={s.key} label={s.label} hint={s.hint} defaultChecked={media[s.key] !== "off"} />
                  </div>
                ) : s.kind === "video" ? (
                  // Video is a pasted link: the uploader only handles photos.
                  <TextField
                    key={s.key}
                    name={s.key}
                    label={s.label}
                    hint={s.hint}
                    type="url"
                    inputMode="url"
                    placeholder="https://res.cloudinary.com/…/video/upload/…/hero.mp4"
                    defaultValue={media[s.key]}
                  />
                ) : (
                  <ImagesField key={s.key} name={s.key} label={s.label} hint={s.hint} value={media[s.key] ? [media[s.key]] : []} max={1} uploads={uploads} />
                ),
              )}
            </div>
          </Section>
        ))}
      </ContentForm>
    </PageBody>
  );
}
