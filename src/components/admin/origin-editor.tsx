import { ContentForm, DeleteButton, ImagesField, LocalizedField, Section, SwitchField, TextField } from "@/components/admin/form-kit";
import type { Origin } from "@/lib/db/content-entities";
import en from "@/lib/i18n/dictionaries/en";
import { deleteOrigin, saveOrigin } from "@/server/content-actions";

export function OriginEditor({ origin, uploads }: { origin?: Origin | null; uploads: boolean }) {
  const o = origin;
  const months = new Set(o?.harvestMonths ?? [10, 11, 12, 1]);
  return (
    <ContentForm
      action={saveOrigin}
      id={o?.id}
      listHref="/admin/origins"
      aside={
        <>
          <SwitchField name="published" label="Published" hint="Visible on the Origins page" defaultChecked={o?.published ?? true} />
          <TextField name="sortOrder" label="Sort order" type="number" defaultValue={o?.sortOrder ?? 0} hint="Lower numbers come first" />
          {o && <DeleteButton action={deleteOrigin.bind(null, o.id)} listHref="/admin/origins" what="origin" />}
        </>
      }
    >
      <Section title="Basics">
        <LocalizedField name="name" label="Name" value={o?.name} placeholder="Yirgacheffe" />
        <TextField name="slug" label="URL slug" defaultValue={o?.slug} placeholder="yirgacheffe" hint="Leave empty to generate from the name" />
        <LocalizedField name="summary" label="Summary" value={o?.summary} multiline rows={3} hint="One or two sentences shown on lists" />
        <LocalizedField name="story" label="Story" value={o?.story} multiline rows={8} hint="Separate paragraphs with a blank line" />
      </Section>

      <Section title="Growing conditions">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="altitudeMin" label="Altitude from (m)" type="number" defaultValue={o?.altitudeMin ?? ""} />
          <TextField name="altitudeMax" label="Altitude to (m)" type="number" defaultValue={o?.altitudeMax ?? ""} />
        </div>
        <LocalizedField name="profile" label="Typical profile" value={o?.profile} placeholder="Jasmine, Bergamot, Lemon" hint="Comma separated" />
        <fieldset className="space-y-2">
          <legend className="text-[13px] font-medium">Harvest months</legend>
          <div className="flex flex-wrap gap-1.5">
            {en.months.map((m, i) => (
              <label key={m} className="cursor-pointer">
                <input type="checkbox" name="harvestMonths" value={i + 1} defaultChecked={months.has(i + 1)} className="peer sr-only" />
                <span className="inline-flex h-8 min-w-11 items-center justify-center rounded-full border px-3 text-xs font-medium text-muted-foreground transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50">
                  {m}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section title="Photo" description="Used on the Origins page and as the hero of the region page.">
        <ImagesField name="image" label="Photo" value={o?.image ? [o.image] : []} max={1} uploads={uploads} />
      </Section>
    </ContentForm>
  );
}
