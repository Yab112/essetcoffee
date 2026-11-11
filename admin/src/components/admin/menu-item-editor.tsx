"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@eset/ui/button";
import { DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@eset/ui/dialog";
import { Input } from "@eset/ui/input";
import { Textarea } from "@eset/ui/textarea";
import { cn } from "@eset/ui/utils";
import { CAFFEINE_LEVELS, ROASTS, TEMPERATURES, type MenuItem } from "@eset/core/types/menu";
import {
  ALLERGENS,
  birr,
  birrDelta,
  CAFFEINE_LABELS,
  DIET_TAGS,
  itemPhotos,
  LABEL_TAGS,
  ROAST_LABELS,
  SPICE_LEVELS,
  spiceOf,
  TEMPERATURE_LABELS,
} from "@eset/core/menu-format";
import type { MenuSectionWithItems, OptionGroupRow } from "@/lib/data/menu";
import { saveMenuItem } from "@/server/menu-actions";
import { ImagesField, SwitchField } from "./form-kit";
import { Notice, StatusBadge } from "./kit";
import { CheckGroup, FormTabs, HoursField, RowsField, TabPanel, useKeepSubmit } from "./menu-fields";

export type MenuOrigin = { id: string; slug: string; name: string; published: boolean };

const TABS = [
  { key: "basics", label: "Basics" },
  { key: "price", label: "Price" },
  { key: "options", label: "Options" },
  { key: "diet", label: "Diet & allergens" },
  { key: "coffee", label: "Coffee" },
  { key: "availability", label: "Availability" },
  { key: "extras", label: "Extras" },
];

const selectCls = "native-select h-8 w-full outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

function Field({ id, label, hint, children, className }: { id: string; label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function ItemEditor({
  item,
  sectionId,
  sections,
  groups,
  origins,
  uploads,
  onDone,
}: {
  item: MenuItem | null;
  sectionId: string;
  sections: MenuSectionWithItems[];
  groups: OptionGroupRow[];
  origins: MenuOrigin[];
  uploads: boolean;
  onDone: () => void;
}) {
  const [state, action, pending] = useActionState(saveMenuItem, undefined);
  const submit = useKeepSubmit(action);
  const [tab, setTab] = useState("basics");
  const [mode, setMode] = useState<"single" | "sizes">(item?.variants.length ? "sizes" : "single");

  // an error opens the tab its field is on (once per answer)
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state?.error && state.field && TABS.some((t) => t.key === state.field)) setTab(state.field);
  }
  // react once per answer, not on every re-render of the page behind
  const handled = useRef<typeof state>(undefined);
  useEffect(() => {
    if (!state?.ok || handled.current === state) return;
    handled.current = state;
    toast.success(item ? "Item updated" : "Item added");
    onDone();
  }, [state, item, onDone]);

  const v = item;
  const sizes = (v?.variants ?? []).map((x) => ({ label: x.label, labelAm: x.labelAm ?? "", price: String(x.price), calories: x.calories != null ? String(x.calories) : "" }));

  return (
    <DialogContent className="flex max-h-[94dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
      <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col" noValidate>
        <div className="border-b px-5 pt-5">
          <DialogHeader>
            <DialogTitle>{v ? `Edit ${v.name}` : "New item"}</DialogTitle>
            <DialogDescription>Changes show on the guest menu as soon as you save.</DialogDescription>
          </DialogHeader>
          <div className="mt-3">
            <FormTabs tabs={TABS} active={tab} onChange={setTab} flagged={state?.error ? state.field : undefined} />
          </div>
        </div>
        {v && <input type="hidden" name="id" value={v.id} />}
        <input type="hidden" name="priceMode" value={mode} />

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
          {/* ---------- Basics */}
          <TabPanel tab="basics" active={tab}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="mi-name" label="Name (English)">
                <Input id="mi-name" name="name" defaultValue={v?.name} maxLength={120} autoFocus placeholder="Macchiato" />
              </Field>
              <Field id="mi-am" label="Name (Amharic)">
                <Input id="mi-am" name="nameAm" lang="am" defaultValue={v?.nameAm ?? ""} maxLength={120} placeholder="ማኪያቶ" />
              </Field>
              <Field id="mi-desc" label="Short description (English)" hint="One or two lines under the name.">
                <Textarea id="mi-desc" name="description" defaultValue={v?.description ?? ""} maxLength={400} rows={2} placeholder="Espresso with a little steamed milk" />
              </Field>
              <Field id="mi-desc-am" label="Short description (Amharic)">
                <Textarea id="mi-desc-am" name="descriptionAm" lang="am" defaultValue={v?.descriptionAm ?? ""} maxLength={400} rows={2} />
              </Field>
              <Field id="mi-det" label="Long description (English)" hint="Shown when a guest opens the item.">
                <Textarea id="mi-det" name="details" defaultValue={v?.details ?? ""} maxLength={3000} rows={5} />
              </Field>
              <Field id="mi-det-am" label="Long description (Amharic)">
                <Textarea id="mi-det-am" name="detailsAm" lang="am" defaultValue={v?.detailsAm ?? ""} maxLength={3000} rows={5} />
              </Field>
            </div>
            <Field id="mi-section" label="Section" className="max-w-xs">
              <select id="mi-section" name="sectionId" defaultValue={v?.sectionId ?? sectionId} className={selectCls}>
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
            <ImagesField
              name="photos"
              label="Photos"
              value={v ? itemPhotos(v) : []}
              max={8}
              uploads={uploads}
              firstLabel="Cover"
              hint="The first photo is the cover. Use the arrows to change the order."
            />
          </TabPanel>

          {/* ---------- Price */}
          <TabPanel tab="price" active={tab}>
            <fieldset className="space-y-2">
              <legend className="text-[13px] font-medium">How is it priced?</legend>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["single", "One price"],
                    ["sizes", "Sizes, each with a price"],
                  ] as const
                ).map(([k, label]) => (
                  <label key={k} className={cn("flex cursor-pointer items-center gap-2 border px-3 py-1.5 text-sm", mode === k && "border-primary bg-primary/5")}>
                    <input type="radio" name="priceModePick" value={k} checked={mode === k} onChange={() => setMode(k)} className="accent-primary" />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div hidden={mode !== "single"} className="space-y-5">
              <Field id="mi-price" label="Price (Birr)" className="max-w-[12rem]">
                <Input id="mi-price" name="price" inputMode="decimal" defaultValue={v?.price ?? ""} placeholder="85" />
              </Field>
              <div className="border p-3">
                <p className="text-[13px] font-medium">Offer (optional)</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Guests see the old price struck through and the offer price, between these dates.</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <Field id="mi-promo" label="Offer price (Birr)">
                    <Input id="mi-promo" name="promoPrice" inputMode="decimal" defaultValue={v?.promoPrice ?? ""} placeholder="70" />
                  </Field>
                  <Field id="mi-promo-from" label="From" hint="Empty: starts now">
                    <Input id="mi-promo-from" type="date" name="promoFrom" defaultValue={v?.promoFrom ?? ""} />
                  </Field>
                  <Field id="mi-promo-to" label="Until (inclusive)" hint="Empty: no end">
                    <Input id="mi-promo-to" type="date" name="promoTo" defaultValue={v?.promoTo ?? ""} />
                  </Field>
                </div>
              </div>
            </div>
            <div hidden={mode !== "sizes"}>
              <RowsField
                name="variants"
                label="Sizes"
                hint="Guests see “from” the lowest price on the list, and every size when they open the item."
                columns={[
                  { key: "label", label: "Size (English)", placeholder: "Small" },
                  { key: "labelAm", label: "Size (Amharic)", lang: "am", placeholder: "ትንሽ" },
                  { key: "price", label: "Price (Br)", inputMode: "decimal", placeholder: "60", className: "w-24" },
                  { key: "calories", label: "Calories", inputMode: "numeric", placeholder: "120", className: "w-24" },
                ]}
                value={sizes}
                max={8}
                addLabel="Add a size"
              />
            </div>
          </TabPanel>

          {/* ---------- Options */}
          <TabPanel tab="options" active={tab}>
            <div>
              <p className="text-[13px] font-medium">Option groups</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Choices guests can ask for, with their price. The menu only shows them; there is no ordering.</p>
            </div>
            {groups.length === 0 ? (
              <Notice>
                No option groups yet.{" "}
                <Link href="/admin/menu/options" target="_blank" className="font-medium underline">
                  Create one ↗
                </Link>
              </Notice>
            ) : (
              <ul className="divide-y border">
                {groups.map((g) => (
                  <li key={g.id}>
                    <label className="flex cursor-pointer items-start gap-3 px-3 py-2.5">
                      <input type="checkbox" name="optionGroupIds" value={g.id} defaultChecked={v?.optionGroupIds.includes(g.id)} className="mt-0.5 size-4 accent-primary" />
                      <span className="min-w-0">
                        <span className="text-sm font-medium">
                          {g.name}
                          {g.nameAm && (
                            <span lang="am" className="ms-2 font-normal text-muted-foreground">
                              {g.nameAm}
                            </span>
                          )}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {g.required ? "Required" : "Optional"} · {g.choices.map((c) => `${c.label}${c.priceDelta ? ` ${birrDelta(c.priceDelta)}` : ""}`).join(", ")}
                        </span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/admin/menu/options" target="_blank" className="inline-block text-xs text-primary underline-offset-2 hover:underline">
              Manage option groups ↗
            </Link>
          </TabPanel>

          {/* ---------- Diet & allergens */}
          <TabPanel tab="diet" active={tab}>
            <CheckGroup name="tags" legend="Diet" options={DIET_TAGS} checked={v?.tags ?? []} hint="Guests can filter the menu by these." />
            <CheckGroup name="allergens" legend="Contains" options={ALLERGENS} checked={v?.allergens ?? []} hint="Shown to guests as “Contains: …”." />
            <fieldset className="space-y-2">
              <legend className="text-[13px] font-medium">Spice level</legend>
              <div className="flex flex-wrap gap-2">
                {SPICE_LEVELS.map((s) => (
                  <label key={s.key} className="flex cursor-pointer items-center gap-2 border px-3 py-1.5 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                    <input type="radio" name="spiceLevel" value={s.key} defaultChecked={String(v ? spiceOf(v) : 0) === s.key} className="accent-primary" />
                    {s.label}
                    <span lang="am" className="text-xs text-muted-foreground">
                      {s.am}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Field id="mi-cal" label="Calories" hint="For the item as a whole. Sizes can have their own on the Price tab." className="max-w-[12rem]">
              <Input id="mi-cal" name="calories" inputMode="numeric" defaultValue={v?.calories ?? ""} placeholder="180" />
            </Field>
          </TabPanel>

          {/* ---------- Coffee */}
          <TabPanel tab="coffee" active={tab}>
            <p className="text-xs text-muted-foreground">For coffee and tea. Leave empty for food.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="mi-origin" label="Coffee region" hint="Links to the region’s page on the website.">
                <select id="mi-origin" name="originId" defaultValue={v?.originId ?? ""} className={selectCls}>
                  <option value="">None</option>
                  {origins.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                      {o.published ? "" : " (not on the website)"}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="mi-roast" label="Roast">
                <select id="mi-roast" name="roast" defaultValue={v?.roast ?? ""} className={selectCls}>
                  <option value="">None</option>
                  {ROASTS.map((r) => (
                    <option key={r} value={r}>
                      {ROAST_LABELS[r].label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="mi-temp" label="Served">
                <select id="mi-temp" name="temperature" defaultValue={v?.temperature ?? ""} className={selectCls}>
                  <option value="">Not stated</option>
                  {TEMPERATURES.map((t) => (
                    <option key={t} value={t}>
                      {TEMPERATURE_LABELS[t].label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="mi-caf" label="Caffeine">
                <select id="mi-caf" name="caffeine" defaultValue={v?.caffeine ?? ""} className={selectCls}>
                  <option value="">Not stated</option>
                  {CAFFEINE_LEVELS.map((c) => (
                    <option key={c} value={c}>
                      {CAFFEINE_LABELS[c].label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </TabPanel>

          {/* ---------- Availability */}
          <TabPanel tab="availability" active={tab}>
            <SwitchField name="visible" label="On the guest menu" hint="Off = hidden from guests" defaultChecked={v?.visible ?? true} />
            <SwitchField name="available" label="Available" hint="Off = sold out (still listed, marked sold out)" defaultChecked={v?.available ?? true} />
            <div className="border-t pt-4">
              <HoursField value={v?.hours} label="Only at certain times" hint="Outside these hours the item is dimmed, with the time it is next served." />
            </div>
            <div className="border-t pt-4">
              <p className="text-[13px] font-medium">Season (optional)</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Guests only see the item between these dates.</p>
              <div className="mt-3 grid max-w-md gap-3 sm:grid-cols-2">
                <Field id="mi-season-from" label="From">
                  <Input id="mi-season-from" type="date" name="availableFrom" defaultValue={v?.availableFrom ?? ""} />
                </Field>
                <Field id="mi-season-to" label="Until (inclusive)">
                  <Input id="mi-season-to" type="date" name="availableTo" defaultValue={v?.availableTo ?? ""} />
                </Field>
              </div>
            </div>
          </TabPanel>

          {/* ---------- Extras */}
          <TabPanel tab="extras" active={tab}>
            <SwitchField
              name="featured"
              label="Featured"
              hint="Shown under “Popular now” at the top of the menu. The first two in a section also get a larger photo."
              defaultChecked={v?.featured ?? false}
            />
            <CheckGroup name="tags" legend="Labels" options={LABEL_TAGS} checked={v?.tags ?? []} />
            <Field id="mi-prep" label="Prep time (minutes)" hint="Shown as “Ready in about … min”." className="max-w-[12rem]">
              <Input id="mi-prep" name="prepMinutes" inputMode="numeric" defaultValue={v?.prepMinutes ?? ""} placeholder="5" />
            </Field>
            <PairingsPicker itemId={v?.id ?? null} sections={sections} value={v?.pairingIds ?? []} />
            <div className="space-y-3 border border-dashed p-3">
              <StatusBadge tone="info">Staff only · never shown to guests</StatusBadge>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field id="mi-code" label="Code" hint="Till or recipe code.">
                  <Input id="mi-code" name="code" defaultValue={v?.code ?? ""} maxLength={40} placeholder="HC-MAC" />
                </Field>
                <Field id="mi-cost" label="Cost price (Birr)" hint="What it costs to make.">
                  <Input id="mi-cost" name="costPrice" inputMode="decimal" defaultValue={v?.costPrice ?? ""} placeholder="22" />
                </Field>
              </div>
            </div>
          </TabPanel>
        </div>

        <div className="space-y-3 border-t bg-muted/50 px-5 py-3">
          {state?.error && <Notice tone="critical">{state.error}</Notice>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onDone}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              Save
            </Button>
          </div>
        </div>
      </form>
    </DialogContent>
  );
}

/** "Goes well with": up to six other items. */
function PairingsPicker({ itemId, sections, value }: { itemId: string | null; sections: MenuSectionWithItems[]; value: string[] }) {
  const [picked, setPicked] = useState<string[]>(value);
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const all = useMemo(() => sections.flatMap((s) => s.items.filter((i) => i.id !== itemId).map((i) => ({ ...i, section: s.name }))), [sections, itemId]);
  const shown = all.filter((i) => !query || i.name.toLowerCase().includes(query) || i.nameAm?.toLowerCase().includes(query));
  const full = picked.length >= 6;
  return (
    <fieldset className="space-y-2">
      <legend className="text-[13px] font-medium">Goes well with</legend>
      <p className="text-xs text-muted-foreground">Up to six items, shown at the bottom of this item for guests. {picked.length ? `${picked.length} picked.` : ""}</p>
      {picked.map((id) => (
        <input key={id} type="hidden" name="pairingIds" value={id} />
      ))}
      {all.length === 0 ? (
        <p className="text-xs text-muted-foreground">There are no other items yet.</p>
      ) : (
        <>
          <div className="relative max-w-xs">
            <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find an item" aria-label="Find an item to pair" className="h-8 ps-8" />
          </div>
          <ul className="max-h-56 divide-y overflow-y-auto border">
            {shown.map((i) => {
              const on = picked.includes(i.id);
              return (
                <li key={i.id}>
                  <label className={cn("flex cursor-pointer items-center gap-3 px-3 py-2 text-sm", !on && full && "cursor-not-allowed opacity-50")}>
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={!on && full}
                      onChange={(e) => setPicked((p) => (e.target.checked ? [...p, i.id] : p.filter((x) => x !== i.id)))}
                      className="size-4 accent-primary"
                    />
                    <span className="min-w-0 flex-1 truncate">{i.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{i.section}</span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{i.price != null ? birr(i.price) : ""}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </fieldset>
  );
}
