import { ContentForm, DeleteButton, ImagesField, LocalizedField, Section, SelectField, SwitchField, TextField, type WaitingChange } from "@/components/admin/form-kit";
import type { Coffee, Origin } from "@/lib/db/content-entities";
import { COFFEE_PROCESSES, COFFEE_STATUSES, COFFEE_TIERS } from "@/lib/db/content-entities";
import en from "@/lib/i18n/dictionaries/en";
import { deleteCoffee, saveCoffee } from "@/server/content-actions";

export function CoffeeEditor({ coffee, origins, uploads, waiting }: { coffee?: Coffee | null; origins: Origin[]; uploads: boolean; waiting?: WaitingChange | null }) {
  const c = coffee;
  return (
    <ContentForm
      action={saveCoffee}
      id={c?.id}
      listHref="/admin/coffees"
      waiting={waiting}
      aside={
        <>
          <SwitchField name="published" label="Published" hint="Visible on the offer list" defaultChecked={c?.published ?? true} />
          <SwitchField name="featured" label="Featured" hint="Shown on the home page" defaultChecked={c?.featured ?? false} />
          <SelectField
            name="status"
            label="Availability"
            defaultValue={c?.status ?? "at_origin"}
            options={COFFEE_STATUSES.map((s) => ({ value: s, label: en.status[s] }))}
          />
          <TextField name="sortOrder" label="Sort order" type="number" defaultValue={c?.sortOrder ?? 0} hint="Lower numbers come first" />
          {c && <DeleteButton action={deleteCoffee.bind(null, c.id)} what="coffee" />}
        </>
      }
    >
      <Section title="Basics" description="How buyers find and refer to this lot.">
        <LocalizedField name="name" label="Name" value={c?.name} placeholder="Yirgacheffe Grade 1 Washed" />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="lotCode" label="Lot code" defaultValue={c?.lotCode} placeholder="ESC-YRG-G1-W" hint="Buyers quote this back to you" />
          <TextField name="slug" label="URL slug" defaultValue={c?.slug} placeholder="yirgacheffe-g1-washed" hint="Leave empty to generate from the name" />
        </div>
      </Section>

      <Section title="Origin & processing">
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            name="originId"
            label="Region"
            defaultValue={c?.originId ?? ""}
            options={[{ value: "", label: "—" }, ...origins.map((o) => ({ value: o.id, label: o.name.en ?? o.slug }))]}
          />
          <TextField name="locality" label="Locality / washing station" defaultValue={c?.locality ?? ""} placeholder="Bensa, Sidama" />
          <SelectField name="process" label="Process" defaultValue={c?.process ?? "washed"} options={COFFEE_PROCESSES.map((p) => ({ value: p, label: en.process[p] }))} />
          <TextField name="varieties" label="Varieties" defaultValue={c?.varieties ?? "Ethiopian heirloom"} />
          <TextField name="altitudeMin" label="Altitude from (m)" type="number" defaultValue={c?.altitudeMin ?? ""} />
          <TextField name="altitudeMax" label="Altitude to (m)" type="number" defaultValue={c?.altitudeMax ?? ""} />
        </div>
      </Section>

      <Section title="Quality">
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField name="grade" label="Grade" defaultValue={c?.grade ?? "G1"} placeholder="G1" />
          <SelectField name="tier" label="Quality tier" defaultValue={c?.tier ?? "specialty"} options={COFFEE_TIERS.map((t) => ({ value: t, label: en.tier[t] }))} />
          <TextField name="cupScore" label="Cup score" inputMode="decimal" defaultValue={c?.cupScore ?? ""} placeholder="86.5" hint="Leave empty to show “On request”" />
        </div>
        <LocalizedField name="notes" label="Cup notes" value={c?.notes} placeholder="Jasmine, Bergamot, Lemon, Black tea" hint="Comma separated" />
        <LocalizedField name="description" label="Description" value={c?.description} multiline rows={4} />
        <TextField name="certifications" label="Certifications" defaultValue={c?.certifications.join(", ") ?? ""} placeholder="Organic, Rainforest Alliance" hint="Comma separated" />
      </Section>

      <Section title="Availability & packing">
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField name="cropYear" label="Crop year" defaultValue={c?.cropYear ?? "2025/26"} />
          <TextField name="bagSize" label="Packing" defaultValue={c?.bagSize ?? "60 kg jute, GrainPro lined"} />
          <TextField name="bagsAvailable" label="Bags available" type="number" defaultValue={c?.bagsAvailable ?? ""} hint="Empty shows “On request”" />
        </div>
      </Section>

      <Section title="Photos" description="The first photo is the main one on the offer list and lot page.">
        <ImagesField name="images" label="Photos" value={c?.images ?? []} uploads={uploads} max={8} />
      </Section>
    </ContentForm>
  );
}
