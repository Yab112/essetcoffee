import { In } from "typeorm";
import { z } from "zod";
import { refresh } from "@api/core/context";
import { invalidate } from "@api/core/cache";
import { audit, requireAnyStaff, requireStaff } from "@api/lib/access/staff";
import { MENU_TAG } from "@api/lib/data/menu";
import { getDb, menuItemRepo, menuOptionGroupRepo, menuSectionRepo, originRepo, settingRepo } from "@api/lib/db";
import {
  CAFFEINE_LEVELS,
  ROASTS,
  TEMPERATURES,
  type MenuChoice,
  type MenuHours,
  type MenuItem,
  type MenuSettings,
  type MenuVariant,
} from "@api/lib/db/menu-entities";
import { ALLERGEN_KEYS, birr, MENU_TAGS } from "@eset/core/menu-format";
import { HHMM } from "@eset/core/menu-time";

// Café menu (Admin → Café → Menu). Changes go live on the guest menu at once:
// café staff must be able to mark something sold out in seconds. Every change
// is in the audit log.

/** `field`: the form field the error is about, so the editor can show its tab. */
export type MenuActionState = { ok?: boolean; error?: string; field?: string; id?: string } | undefined;

const uuid = z.uuid();
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `At most ${max} characters`)
    .transform((v) => v || null)
    .nullable();
const money = (label: string) =>
  z
    .string()
    .trim()
    .transform((v) => v.replace(/[,\s]|br|birr|etb/gi, ""))
    .refine((v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) < 1_000_000), `${label}: a number like 85 or 85.50`)
    .transform((v) => (v === "" ? null : Number(v)));
const price = money("Price");
const int = (label: string, max: number) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) <= max), `${label}: a whole number up to ${max}`)
    .transform((v) => (v === "" ? null : Number(v)));
const date = (label: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), `${label}: pick a date`)
    .transform((v) => v || null);
const oneOf = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .string()
    .transform((v) => v || null)
    .pipe(z.enum(values).nullable());

function done() {
  invalidate(MENU_TAG);
  refresh();
}

const form = (f: FormData, k: string) => (f.get(k) as string | null) ?? "";
const all = (f: FormData, k: string) => f.getAll(k).map(String);
const fail = (error: string, field?: string): MenuActionState => ({ error, field });
const firstIssue = (e: z.ZodError, fallback = "Check the form"): MenuActionState => fail(e.issues[0]?.message ?? fallback, String(e.issues[0]?.path[0] ?? ""));

/** Serving hours from the `hoursOn`, `hoursDays`, `hoursFrom`, `hoursTo` fields. */
function parseHours(f: FormData): MenuHours | null | string {
  if (form(f, "hoursOn") !== "true") return null;
  const days = [...new Set(all(f, "hoursDays").map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort();
  const from = form(f, "hoursFrom").trim();
  const to = form(f, "hoursTo").trim();
  if (!days.length) return "Hours: pick at least one day";
  if (!HHMM.test(from) || !HHMM.test(to)) return "Hours: give a start and an end time";
  if (from === to) return "Hours: the end time must differ from the start time";
  return { days, from, to };
}

/** Photo URLs from an image field (a JSON list). */
function parsePhotos(raw: string, max: number): string[] | string {
  try {
    const list = JSON.parse(raw || "[]");
    if (!Array.isArray(list)) return "Photos: invalid value";
    const urls = list.map(String).filter((u) => z.url().safeParse(u).success && /^https?:/i.test(u));
    return [...new Set(urls)].slice(0, max);
  } catch {
    return "Photos: invalid value";
  }
}

// ---------- Sections

const sectionSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  nameAm: text(80),
  note: text(200),
  noteAm: text(200),
  visible: z.boolean(),
});

export async function saveMenuSection(_: MenuActionState, f: FormData): Promise<MenuActionState> {
  const staff = await requireStaff("menu.manage");
  const parsed = sectionSchema.safeParse({ name: form(f, "name"), nameAm: form(f, "nameAm"), note: form(f, "note"), noteAm: form(f, "noteAm"), visible: f.get("visible") === "true" });
  if (!parsed.success) return firstIssue(parsed.error);
  const photos = parsePhotos(form(f, "photo"), 1);
  if (typeof photos === "string") return fail(photos, "photo");
  const hours = parseHours(f);
  if (typeof hours === "string") return fail(hours, "hours");
  const data = { ...parsed.data, photo: photos[0] ?? null, hours };
  const repo = await menuSectionRepo();
  const id = form(f, "id");
  if (id) await repo.update({ id: uuid.parse(id) }, data);
  else {
    const last = await repo.find({ order: { sortOrder: "DESC" }, take: 1 });
    await repo.insert({ ...data, sortOrder: (last[0]?.sortOrder ?? 0) + 10 });
  }
  await audit(staff, "menu.section_saved", data.name, { new: !id, hours: hours ? `${hours.from}–${hours.to}` : null });
  done();
  return { ok: true };
}

export async function deleteMenuSection(id: string) {
  const staff = await requireStaff("menu.manage");
  const repo = await menuSectionRepo();
  const row = await repo.findOneBy({ id: uuid.parse(id) });
  if (!row) return { ok: true };
  const items = await (await menuItemRepo()).find({ where: { sectionId: row.id }, select: { id: true } });
  await (await menuItemRepo()).delete({ sectionId: row.id });
  await repo.delete({ id: row.id });
  await dropPairings(items.map((i) => i.id));
  await audit(staff, "menu.section_deleted", row.name, { items: items.length });
  done();
  return { ok: true };
}

/** Other items stop pointing at deleted ones in "Goes well with". */
async function dropPairings(ids: string[]) {
  if (!ids.length) return;
  await (await getDb()).query(
    `UPDATE menu_items SET pairing_ids = ARRAY(SELECT x FROM unnest(pairing_ids) x WHERE x <> ALL($1::uuid[])) WHERE pairing_ids && $1::uuid[]`,
    [ids],
  );
}

// ---------- Items

/**
 * Sizes from the editor (a JSON list of { label, labelAm, price, calories }),
 * or the older "Small = 60" per line.
 */
function parseVariants(raw: string): MenuVariant[] | string {
  const out: MenuVariant[] = [];
  const trimmed = raw.trim();
  if (trimmed.startsWith("[")) {
    let rows: unknown;
    try {
      rows = JSON.parse(trimmed);
    } catch {
      return "Sizes: invalid value";
    }
    if (!Array.isArray(rows)) return "Sizes: invalid value";
    for (const [k, r] of rows.entries()) {
      const row = (r ?? {}) as Record<string, unknown>;
      const label = String(row.label ?? "").trim();
      const labelAm = String(row.labelAm ?? "").trim();
      const p = price.safeParse(String(row.price ?? ""));
      const cal = int("Calories", 5000).safeParse(String(row.calories ?? ""));
      if (!label && !labelAm && !String(row.price ?? "").trim()) continue; // empty row
      if (!label) return `Size ${k + 1}: give it a name, such as “Small”`;
      if (!p.success || p.data == null) return `Size “${label}”: give a price, like 60`;
      if (!cal.success) return `Size “${label}”: calories must be a whole number`;
      out.push({ label: label.slice(0, 40), labelAm: labelAm.slice(0, 40) || null, price: p.data, calories: cal.data });
    }
    return out.slice(0, 8);
  }
  for (const line of raw.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const m = line.match(/^(.+?)\s*[=:\-–]\s*([\d.,]+)\s*(br|birr|etb)?$/i);
    if (!m) return `Sizes: write each as “Small = 60” (couldn’t read “${line}”)`;
    const p = Number(m[2].replace(/,/g, ""));
    if (!Number.isFinite(p) || p < 0) return `Sizes: “${line}” has no valid price`;
    out.push({ label: m[1].slice(0, 40), price: Math.round(p * 100) / 100 });
  }
  return out.slice(0, 8);
}

const TAG_KEYS = MENU_TAGS.map((t) => t.key).filter((k) => k !== "spicy") as [string, ...string[]];

const itemSchema = z.object({
  sectionId: uuid,
  name: z.string().trim().min(1, "Name is required").max(120),
  nameAm: text(120),
  description: text(400),
  descriptionAm: text(400),
  details: text(3000),
  detailsAm: text(3000),
  price,
  promoPrice: money("Offer price"),
  promoFrom: date("Offer start"),
  promoTo: date("Offer end"),
  tags: z.array(z.enum(TAG_KEYS)),
  allergens: z.array(z.enum(ALLERGEN_KEYS as [string, ...string[]])),
  spiceLevel: z.coerce.number().int().min(0).max(3),
  calories: int("Calories", 5000),
  caffeine: oneOf(CAFFEINE_LEVELS),
  originId: z
    .string()
    .transform((v) => v || null)
    .pipe(uuid.nullable()),
  roast: oneOf(ROASTS),
  temperature: oneOf(TEMPERATURES),
  featured: z.boolean(),
  availableFrom: date("Season start"),
  availableTo: date("Season end"),
  prepMinutes: int("Prep time", 240),
  optionGroupIds: z.array(uuid).max(8, "At most 8 option groups"),
  pairingIds: z.array(uuid),
  code: text(40),
  costPrice: money("Cost price"),
  available: z.boolean(),
  visible: z.boolean(),
});

/** Which editor tab each field is on (the admin uses the same names). */
const FIELD_TAB: Record<string, string> = {
  sectionId: "basics",
  name: "basics",
  nameAm: "basics",
  description: "basics",
  descriptionAm: "basics",
  details: "basics",
  detailsAm: "basics",
  photos: "basics",
  price: "price",
  variants: "price",
  promoPrice: "price",
  promoFrom: "price",
  promoTo: "price",
  optionGroupIds: "options",
  tags: "diet",
  allergens: "diet",
  spiceLevel: "diet",
  calories: "diet",
  originId: "coffee",
  roast: "coffee",
  temperature: "coffee",
  caffeine: "coffee",
  available: "availability",
  visible: "availability",
  hours: "availability",
  availableFrom: "availability",
  availableTo: "availability",
  featured: "extras",
  prepMinutes: "extras",
  pairingIds: "extras",
  code: "extras",
  costPrice: "extras",
};
const failOn = (error: string, field: string): MenuActionState => ({ error, field: FIELD_TAB[field] ?? field });

export async function saveMenuItem(_: MenuActionState, f: FormData): Promise<MenuActionState> {
  const staff = await requireStaff("menu.manage");
  const id = form(f, "id") ? uuid.parse(form(f, "id")) : null;

  // older admin screens send one photo as "photo"
  const photos = parsePhotos(f.has("photos") ? form(f, "photos") : form(f, "photo"), 8);
  if (typeof photos === "string") return failOn(photos, "photos");

  const parsed = itemSchema.safeParse({
    sectionId: form(f, "sectionId"),
    name: form(f, "name"),
    nameAm: form(f, "nameAm"),
    description: form(f, "description"),
    descriptionAm: form(f, "descriptionAm"),
    details: form(f, "details"),
    detailsAm: form(f, "detailsAm"),
    price: form(f, "price"),
    promoPrice: form(f, "promoPrice"),
    promoFrom: form(f, "promoFrom"),
    promoTo: form(f, "promoTo"),
    tags: all(f, "tags").filter((t) => t !== "spicy"),
    allergens: all(f, "allergens"),
    spiceLevel: form(f, "spiceLevel") || "0",
    calories: form(f, "calories"),
    caffeine: form(f, "caffeine"),
    originId: form(f, "originId"),
    roast: form(f, "roast"),
    temperature: form(f, "temperature"),
    featured: f.get("featured") === "true",
    availableFrom: form(f, "availableFrom"),
    availableTo: form(f, "availableTo"),
    prepMinutes: form(f, "prepMinutes"),
    optionGroupIds: [...new Set(all(f, "optionGroupIds"))],
    pairingIds: [...new Set(all(f, "pairingIds"))].filter((p) => p !== id),
    code: form(f, "code"),
    costPrice: form(f, "costPrice"),
    available: f.get("available") === "true",
    visible: f.get("visible") === "true",
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return failOn(issue?.message ?? "Check the form", String(issue?.path[0] ?? ""));
  }
  const d = parsed.data;

  let variants = parseVariants(form(f, "variants"));
  if (typeof variants === "string") return failOn(variants, "variants");
  let itemPrice = d.price;
  const mode = form(f, "priceMode");
  if (mode === "sizes") itemPrice = null;
  if (mode === "single") variants = [];
  if (mode === "sizes" && variants.length === 0) return failOn("Add at least one size with its price", "variants");
  if (itemPrice == null && variants.length === 0) return failOn("Give a price, or sizes with their prices", "price");

  // an offer is for single-price items
  let { promoPrice, promoFrom, promoTo } = d;
  if (promoPrice != null && itemPrice == null) return failOn("An offer price works for items with one price, not sizes", "promoPrice");
  if (promoPrice == null || itemPrice == null) [promoPrice, promoFrom, promoTo] = [null, null, null];
  else if (promoPrice >= itemPrice) return failOn(`The offer price must be lower than the price (${birr(itemPrice)})`, "promoPrice");
  if (promoFrom && promoTo && promoFrom > promoTo) return failOn("The offer ends before it starts", "promoTo");
  if (d.availableFrom && d.availableTo && d.availableFrom > d.availableTo) return failOn("The season ends before it starts", "availableTo");

  const hours = parseHours(f);
  if (typeof hours === "string") return failOn(hours, "hours");

  // links must point at things that exist
  const [section, groups, pairs, origin] = await Promise.all([
    (await menuSectionRepo()).findOneBy({ id: d.sectionId }),
    d.optionGroupIds.length ? (await menuOptionGroupRepo()).find({ where: { id: In(d.optionGroupIds) }, select: { id: true } }) : [],
    d.pairingIds.length ? (await menuItemRepo()).find({ where: { id: In(d.pairingIds) }, select: { id: true } }) : [],
    d.originId ? (await originRepo()).findOne({ where: { id: d.originId }, select: { id: true } }) : null,
  ]);
  if (!section) return failOn("Pick a section", "sectionId");
  if (d.originId && !origin) return failOn("That coffee region no longer exists", "originId");
  const known = (ids: string[], rows: { id: string }[]) => ids.filter((x) => rows.some((r) => r.id === x));

  const data: Partial<MenuItem> = {
    ...d,
    price: itemPrice,
    variants,
    promoPrice,
    promoFrom,
    promoTo,
    // the "spicy" label follows the spice level
    tags: [...d.tags, ...(d.spiceLevel > 0 ? ["spicy"] : [])],
    photos,
    photo: photos[0] ?? null,
    hours,
    optionGroupIds: known(d.optionGroupIds, groups),
    pairingIds: known(d.pairingIds, pairs).slice(0, 6),
  };

  const repo = await menuItemRepo();
  let savedId = id;
  if (id) await repo.update({ id }, data);
  else {
    const last = await repo.find({ where: { sectionId: d.sectionId }, order: { sortOrder: "DESC" }, take: 1 });
    const r = await repo.insert({ ...data, sortOrder: (last[0]?.sortOrder ?? 0) + 10 });
    savedId = r.identifiers[0]?.id ?? null;
  }
  await audit(staff, "menu.item_saved", d.name, { new: !id, price: itemPrice, variants: variants.length, promo: promoPrice });
  done();
  return { ok: true, id: savedId ?? undefined };
}

export async function deleteMenuItem(id: string) {
  const staff = await requireStaff("menu.manage");
  const repo = await menuItemRepo();
  const row = await repo.findOneBy({ id: uuid.parse(id) });
  if (!row) return { ok: true };
  await repo.delete({ id: row.id });
  await dropPairings([row.id]);
  await audit(staff, "menu.item_deleted", row.name, { price: row.price });
  done();
  return { ok: true };
}

/**
 * Quick switches: sold out / hidden. Sold out also works with "Mark items
 * sold out" alone (the Sold out board); hiding needs "Manage the café menu".
 */
export async function setMenuItemFlag(id: string, flag: "available" | "visible", on: boolean) {
  const staff = flag === "available" ? await requireAnyStaff("menu.stock", "menu.manage") : await requireStaff("menu.manage");
  if (flag !== "available" && flag !== "visible") return { ok: false };
  const repo = await menuItemRepo();
  const row = await repo.findOneBy({ id: uuid.parse(id) });
  if (!row) return { ok: false };
  await repo.update({ id: row.id }, { [flag]: z.boolean().parse(on) });
  const action = flag === "available" ? (on ? "menu.item_back" : "menu.item_sold_out") : on ? "menu.item_shown" : "menu.item_hidden";
  await audit(staff, action, row.name);
  done();
  return { ok: true };
}

/** Move a section or an item one place up or down. */
export async function moveMenuEntry(kind: "section" | "item", id: string, dir: -1 | 1) {
  await requireStaff("menu.manage");
  const key = uuid.parse(id);
  if (kind === "section") {
    const repo = await menuSectionRepo();
    const list = await repo.find({ order: { sortOrder: "ASC", createdAt: "ASC" } });
    await swap(list, key, dir, (rid, sortOrder) => repo.update({ id: rid }, { sortOrder }));
  } else {
    const repo = await menuItemRepo();
    const row = await repo.findOneBy({ id: key });
    if (!row) return { ok: false };
    const list = await repo.find({ where: { sectionId: row.sectionId }, order: { sortOrder: "ASC", createdAt: "ASC" } });
    await swap(list, key, dir, (rid, sortOrder) => repo.update({ id: rid }, { sortOrder }));
  }
  done();
  return { ok: true };
}

async function swap<T extends { id: string }>(list: T[], id: string, dir: -1 | 1, save: (id: string, sortOrder: number) => Promise<unknown>) {
  const i = list.findIndex((r) => r.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  // renumber the whole list, so equal sort orders can't get stuck
  await Promise.all(list.map((r, k) => save(r.id, (k + 1) * 10)));
}

/** A copy placed right after the original, hidden from guests until someone checks it. */
export async function duplicateMenuItem(id: string): Promise<MenuActionState> {
  const staff = await requireStaff("menu.manage");
  const repo = await menuItemRepo();
  const row = await repo.findOneBy({ id: uuid.parse(id) });
  if (!row) return fail("That item was not found.");
  const { id: _id, createdAt: _c, updatedAt: _u, section: _s, ...rest } = row;
  void [_id, _c, _u, _s];
  const name = `${row.name} (copy)`.slice(0, 120);
  const r = await repo.insert({ ...rest, name, code: null, featured: false, visible: false, sortOrder: row.sortOrder + 1 });
  const list = await repo.find({ where: { sectionId: row.sectionId }, order: { sortOrder: "ASC", createdAt: "ASC" } });
  await Promise.all(list.map((x, k) => repo.update({ id: x.id }, { sortOrder: (k + 1) * 10 })));
  await audit(staff, "menu.item_duplicated", row.name, { copy: name });
  done();
  return { ok: true, id: r.identifiers[0]?.id };
}

// ---------- Price changes

export type PriceScope = { kind: "all" } | { kind: "section"; id: string } | { kind: "items"; ids: string[] };

const percentSchema = z
  .number()
  .finite()
  .min(-90, "At most 90% down")
  .max(200, "At most 200% up")
  .refine((n) => n !== 0, "Give a percentage other than 0");

async function scopeItems(scope: PriceScope): Promise<MenuItem[]> {
  const repo = await menuItemRepo();
  const order = { sortOrder: "ASC", createdAt: "ASC" } as const;
  if (scope.kind === "section") return repo.find({ where: { sectionId: uuid.parse(scope.id) }, order });
  if (scope.kind === "items") {
    const ids = z.array(uuid).min(1, "Pick at least one item").max(500).parse(scope.ids);
    return repo.find({ where: { id: In(ids) }, order });
  }
  return repo.find({ order });
}

/**
 * New prices, rounded to whole birr. Offer and cost prices stay as they are,
 * except an offer that is no longer below the new price: that one is removed.
 */
function bump(i: MenuItem, percent: number) {
  const f = (p: number) => Math.max(0, Math.round(p * (1 + percent / 100)));
  const price = i.price == null ? null : f(i.price);
  const variants = i.variants.map((v) => ({ ...v, price: f(v.price) }));
  const changed = price !== i.price || variants.some((v, k) => v.price !== i.variants[k].price);
  const dropPromo = i.promoPrice != null && price != null && i.promoPrice >= price;
  return { price, variants, changed, dropPromo };
}

const priceLine = (p: { price: number | null; variants: MenuVariant[] }) =>
  p.variants.length ? p.variants.map((v) => `${v.label} ${birr(v.price)}`).join(" · ") : p.price == null ? "—" : birr(p.price);

/** What a percentage change would do, without saving: how many items change, and a few examples. */
export async function previewPriceChange(scope: PriceScope, percent: number) {
  await requireStaff("menu.manage");
  const pct = percentSchema.safeParse(percent);
  if (!pct.success) return { error: pct.error.issues[0]?.message ?? "Check the percentage" };
  const items = await scopeItems(scope);
  const changes = items.map((i) => ({ i, b: bump(i, pct.data) })).filter((x) => x.b.changed);
  return {
    total: items.length,
    changed: changes.length,
    examples: changes.slice(0, 6).map(({ i, b }) => ({ name: i.name, before: priceLine(i), after: priceLine(b) })),
  };
}

/** Applies the change. `expected` is the count from the preview: if the menu changed in between, nothing is saved. */
export async function applyPriceChange(scope: PriceScope, percent: number, expected: number) {
  const staff = await requireStaff("menu.manage");
  const pct = percentSchema.safeParse(percent);
  if (!pct.success) return { error: pct.error.issues[0]?.message ?? "Check the percentage" };
  const items = await scopeItems(scope);
  const changes = items.map((i) => ({ i, b: bump(i, pct.data) })).filter((x) => x.b.changed);
  if (changes.length !== expected) return { error: "The menu changed since the preview. Check the numbers again." };
  await (await getDb()).transaction(async (m) => {
    for (const { i, b } of changes) await m.getRepository<MenuItem>("MenuItem").update({ id: i.id }, { price: b.price, variants: b.variants, ...(b.dropPromo ? { promoPrice: null, promoFrom: null, promoTo: null } : {}) });
  });
  await audit(staff, "menu.prices_changed", scope.kind === "section" ? `section ${scope.id}` : scope.kind, { percent: pct.data, items: changes.length });
  done();
  return { ok: true, changed: changes.length };
}

// ---------- Option groups (Café → Option groups)

const groupSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  nameAm: text(80),
  required: z.boolean(),
  max: z.coerce.number().int("Most: a whole number").min(1, "Most: at least 1").max(20),
  min: z.coerce.number().int().min(0).max(20),
});

/** "Oat milk = 20" rows from the editor, as a JSON list of { label, labelAm, priceDelta }. */
function parseChoices(raw: string): MenuChoice[] | string {
  let rows: unknown;
  try {
    rows = JSON.parse(raw || "[]");
  } catch {
    return "Choices: invalid value";
  }
  if (!Array.isArray(rows)) return "Choices: invalid value";
  const out: MenuChoice[] = [];
  for (const [k, r] of rows.entries()) {
    const row = (r ?? {}) as Record<string, unknown>;
    const label = String(row.label ?? "").trim();
    const labelAm = String(row.labelAm ?? "").trim();
    const rawDelta = String(row.priceDelta ?? "").trim().replace(/[,\s]|br|birr|etb/gi, "").replace(/^\+/, "").replace("−", "-");
    if (!label && !labelAm && !rawDelta) continue;
    if (!label) return `Choice ${k + 1}: give it a name, such as “Oat milk”`;
    if (rawDelta && !/^-?\d+(\.\d{1,2})?$/.test(rawDelta)) return `“${label}”: the price change is a number, like 20 or 0`;
    const delta = rawDelta ? Number(rawDelta) : 0;
    if (Math.abs(delta) >= 100_000) return `“${label}”: that price change is too large`;
    out.push({ label: label.slice(0, 60), labelAm: labelAm.slice(0, 60) || null, priceDelta: delta });
  }
  if (!out.length) return "Add at least one choice";
  if (out.length > 20) return "At most 20 choices";
  return out;
}

export async function saveOptionGroup(_: MenuActionState, f: FormData): Promise<MenuActionState> {
  const staff = await requireStaff("menu.manage");
  const required = f.get("required") === "true";
  const parsed = groupSchema.safeParse({ name: form(f, "name"), nameAm: form(f, "nameAm"), required, max: form(f, "max") || "1", min: required ? form(f, "min") || "1" : "0" });
  if (!parsed.success) return firstIssue(parsed.error);
  const choices = parseChoices(form(f, "choices"));
  if (typeof choices === "string") return fail(choices, "choices");
  const g = parsed.data;
  const max = Math.min(g.max, choices.length);
  const min = required ? Math.min(Math.max(1, g.min), max) : 0;
  const data = { name: g.name, nameAm: g.nameAm, required, min, max, choices };
  const repo = await menuOptionGroupRepo();
  const id = form(f, "id");
  let savedId: string | undefined = id || undefined;
  if (id) await repo.update({ id: uuid.parse(id) }, data);
  else {
    const last = await repo.find({ order: { sortOrder: "DESC" }, take: 1 });
    const r = await repo.insert({ ...data, sortOrder: (last[0]?.sortOrder ?? 0) + 10 });
    savedId = r.identifiers[0]?.id;
  }
  await audit(staff, "menu.option_group_saved", data.name, { new: !id, choices: choices.length });
  done();
  return { ok: true, id: savedId };
}

export async function deleteOptionGroup(id: string) {
  const staff = await requireStaff("menu.manage");
  const repo = await menuOptionGroupRepo();
  const row = await repo.findOneBy({ id: uuid.parse(id) });
  if (!row) return { ok: true };
  // TypeORM answers an UPDATE with [rows, count]
  const [, used] = (await (await getDb()).query(
    `UPDATE menu_items SET option_group_ids = array_remove(option_group_ids, $1::uuid) WHERE $1::uuid = ANY(option_group_ids)`,
    [row.id],
  )) as [unknown[], number];
  await repo.delete({ id: row.id });
  await audit(staff, "menu.option_group_deleted", row.name, { items: used });
  done();
  return { ok: true };
}

export async function moveOptionGroup(id: string, dir: -1 | 1) {
  await requireStaff("menu.manage");
  const repo = await menuOptionGroupRepo();
  const list = await repo.find({ order: { sortOrder: "ASC", createdAt: "ASC" } });
  await swap(list, uuid.parse(id), dir, (rid, sortOrder) => repo.update({ id: rid }, { sortOrder }));
  done();
  return { ok: true };
}

// ---------- Menu settings

const settingsSchema = z.object({
  footerNote: text(300),
  footerNoteAm: text(300),
  soldOutResetAt: z
    .string()
    .trim()
    .refine((v) => v === "" || HHMM.test(v), "Reset time: a time like 06:00")
    .transform((v) => v || null),
});

export async function saveMenuSettings(_: MenuActionState, f: FormData): Promise<MenuActionState> {
  const staff = await requireStaff("menu.manage");
  const parsed = settingsSchema.safeParse({ footerNote: form(f, "footerNote"), footerNoteAm: form(f, "footerNoteAm"), soldOutResetAt: form(f, "soldOutResetAt") });
  if (!parsed.success) return firstIssue(parsed.error);
  const value: MenuSettings = parsed.data;
  await (await settingRepo()).save({ key: "menu", value });
  await audit(staff, "menu.settings_saved", null, { footer: !!value.footerNote, soldOutResetAt: value.soldOutResetAt });
  done();
  return { ok: true };
}
