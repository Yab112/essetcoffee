import { ContentForm, DeleteButton, ImagesField, LocalizedField, Section, SelectField, SwitchField, TextField, type WaitingChange } from "@/components/admin/form-kit";
import { COFFEE_PROCESSES, type Origin } from "@/lib/db/content-entities";
import en from "@/lib/i18n/dictionaries/en";
import { deleteOrigin, saveOrigin } from "@/server/content-actions";

export function OriginEditor({ origin, uploads, waiting }: { origin?: Origin | null; uploads: boolean; waiting?: WaitingChange | null }) {
  const o = origin;
  const months = new Set(o?.harvestMonths ?? [10, 11, 12, 1]);
  const processes = new Set(o?.processes ?? []);
  const scaleOptions = [
    { value: "", label: "Not set" },
    ...["1", "2", "3", "4", "5"].map((v) => ({ value: v, label: `${v} / 5` })),
  ];
  return (
    <ContentForm
      action={saveOrigin}
      id={o?.id}
      listHref="/admin/origins"
      waiting={waiting}
      aside={
        <>
          <SwitchField name="published" label="Published" hint="Visible on the Origins page" defaultChecked={o?.published ?? true} />
          <TextField name="sortOrder" label="Sort order" type="number" defaultValue={o?.sortOrder ?? 0} hint="Lower numbers come first" />
          {o && <DeleteButton action={deleteOrigin.bind(null, o.id)} what="origin" />}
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
                <span className="inline-flex h-8 min-w-11 items-center justify-center border px-3 text-xs font-medium text-muted-foreground transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50">
                  {m}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section title="For buyers" description="Shown on the region page and in the comparison table. Use typical values for the region; lots vary.">
        <LocalizedField name="zone" label="Zone / regional state" value={o?.zone} placeholder="Gedeo Zone, South Ethiopia" />
        <TextField name="keyAreas" label="Main growing districts" defaultValue={o?.keyAreas ?? ""} placeholder="Yirgacheffe, Kochere, Gedeb" hint="Comma separated" />
        <TextField name="varieties" label="Varieties" defaultValue={o?.varieties ?? ""} placeholder="Ethiopian landraces, JARC 74110" />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="grades" label="Typical grades" defaultValue={o?.grades ?? ""} placeholder="G1–G2" />
          <TextField name="rainfall" label="Annual rainfall" defaultValue={o?.rainfall ?? ""} placeholder="1,200–1,800 mm" />
        </div>
        <fieldset className="space-y-2">
          <legend className="text-[13px] font-medium">Processes the region is known for</legend>
          <div className="flex flex-wrap gap-1.5">
            {COFFEE_PROCESSES.map((p) => (
              <label key={p} className="cursor-pointer">
                <input type="checkbox" name="processes" value={p} defaultChecked={processes.has(p)} className="peer sr-only" />
                <span className="inline-flex h-8 items-center justify-center border px-3 text-xs font-medium text-muted-foreground transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50">
                  {en.process[p]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <LocalizedField name="soil" label="Soil" value={o?.soil} placeholder="Deep, fertile red-brown soils" />
        <div className="grid gap-5 sm:grid-cols-3">
          <SelectField name="acidity" label="Acidity" options={scaleOptions} defaultValue={o?.acidity?.toString() ?? ""} />
          <SelectField name="body" label="Body" options={scaleOptions} defaultValue={o?.body?.toString() ?? ""} />
          <SelectField name="sweetness" label="Sweetness" options={scaleOptions} defaultValue={o?.sweetness?.toString() ?? ""} />
        </div>
        <LocalizedField name="bestFor" label="Best for" value={o?.bestFor} multiline rows={2} hint="How roasters use it: roast style, menus, blends" />
        <LocalizedField name="ourWork" label="What we do here" value={o?.ourWork} multiline rows={2} hint="Your farm, partner stations, what you can offer from this region" />
      </Section>

      <Section title="Map" description="Centre of the growing area. Find it on Google Maps: right-click a spot and copy the numbers.">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="lat" label="Latitude" defaultValue={o?.lat ?? ""} placeholder="6.16" inputMode="decimal" hint="Between 3 and 15" />
          <TextField name="lng" label="Longitude" defaultValue={o?.lng ?? ""} placeholder="38.20" inputMode="decimal" hint="Between 33 and 48" />
        </div>
      </Section>

      <Section title="Photo" description="Used on the Origins page and as the hero of the region page.">
        <ImagesField name="image" label="Photo" value={o?.image ? [o.image] : []} max={1} uploads={uploads} />
      </Section>
    </ContentForm>
  );
}
