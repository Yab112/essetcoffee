import { refresh } from "@api/core/context";
import { invalidate } from "@api/core/cache";
import { z } from "zod";
import { audit, requireStaff } from "@api/lib/access/staff";
import { MENU_TAG } from "@api/lib/data/menu";
import { menuItemRepo, menuSectionRepo } from "@api/lib/db";
import type { MenuVariant } from "@api/lib/db/menu-entities";
import { MENU_TAGS } from "@eset/shared/menu-format";

// Café menu (Admin → Café → Menu). Changes go live on the guest menu at once:
// café staff must be able to mark something sold out in seconds. Every change
// is in the audit log.

export type MenuActionState = { ok?: boolean; error?: string } | undefined;

const uuid = z.uuid();
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `At most ${max} characters`)
    .transform((v) => v || null)
    .nullable();
const price = z
  .string()
  .trim()
  .transform((v) => v.replace(/[,\s]|br|birr|etb/gi, ""))
  .refine((v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) < 1_000_000), "Price: a number like 85 or 85.50")
  .transform((v) => (v === "" ? null : Number(v)));

function done() {
  invalidate(MENU_TAG);
  refresh();
}

const form = (f: FormData, k: string) => (f.get(k) as string | null) ?? "";

// ---------- Sections

const sectionSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  nameAm: text(80),
  note: text(200),
  visible: z.boolean(),
});

export async function saveMenuSection(_: MenuActionState, f: FormData): Promise<MenuActionState> {
  const staff = await requireStaff("menu.manage");
  const parsed = sectionSchema.safeParse({ name: form(f, "name"), nameAm: form(f, "nameAm"), note: form(f, "note"), visible: f.get("visible") === "true" });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form" };
  const repo = await menuSectionRepo();
  const id = form(f, "id");
  if (id) await repo.update({ id: uuid.parse(id) }, parsed.data);
  else {
    const last = await repo.find({ order: { sortOrder: "DESC" }, take: 1 });
    await repo.insert({ ...parsed.data, sortOrder: (last[0]?.sortOrder ?? 0) + 10 });
  }
  await audit(staff, "menu.section_saved", parsed.data.name, { new: !id });
  done();
  return { ok: true };
}

export async function deleteMenuSection(id: string) {
  const staff = await requireStaff("menu.manage");
  const repo = await menuSectionRepo();
  const row = await repo.findOneBy({ id: uuid.parse(id) });
  if (!row) return { ok: true };
  const items = await (await menuItemRepo()).countBy({ sectionId: row.id });
  await (await menuItemRepo()).delete({ sectionId: row.id });
  await repo.delete({ id: row.id });
  await audit(staff, "menu.section_deleted", row.name, { items });
  done();
  return { ok: true };
}

// ---------- Items

/** "Small = 60" per line → [{ label: "Small", price: 60 }]. */
function parseVariants(raw: string): MenuVariant[] | string {
  const out: MenuVariant[] = [];
  for (const line of raw.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const m = line.match(/^(.+?)\s*[=:\-–]\s*([\d.,]+)\s*(br|birr|etb)?$/i);
    if (!m) return `Sizes: write each as “Small = 60” (couldn’t read “${line}”)`;
    const p = Number(m[2].replace(/,/g, ""));
    if (!Number.isFinite(p) || p < 0) return `Sizes: “${line}” has no valid price`;
    out.push({ label: m[1].slice(0, 40), price: Math.round(p * 100) / 100 });
  }
  return out.slice(0, 8);
}

const itemSchema = z.object({
  sectionId: uuid,
  name: z.string().trim().min(1, "Name is required").max(120),
  nameAm: text(120),
  description: text(400),
  descriptionAm: text(400),
  price,
  tags: z.array(z.enum(MENU_TAGS.map((t) => t.key) as [string, ...string[]])),
  photo: z.url().nullable(),
  available: z.boolean(),
  visible: z.boolean(),
});

export async function saveMenuItem(_: MenuActionState, f: FormData): Promise<MenuActionState> {
  const staff = await requireStaff("menu.manage");
  let photo: string | null = null;
  try {
    photo = (JSON.parse(form(f, "photo") || "[]") as string[])[0] ?? null;
  } catch {
    return { error: "Photo: invalid value" };
  }
  const parsed = itemSchema.safeParse({
    sectionId: form(f, "sectionId"),
    name: form(f, "name"),
    nameAm: form(f, "nameAm"),
    description: form(f, "description"),
    descriptionAm: form(f, "descriptionAm"),
    price: form(f, "price"),
    tags: f.getAll("tags"),
    photo,
    available: f.get("available") === "true",
    visible: f.get("visible") === "true",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form" };
  const variants = parseVariants(form(f, "variants"));
  if (typeof variants === "string") return { error: variants };
  if (parsed.data.price == null && variants.length === 0) return { error: "Give a price, or sizes with their prices" };

  const repo = await menuItemRepo();
  const id = form(f, "id");
  const data = { ...parsed.data, variants };
  if (id) await repo.update({ id: uuid.parse(id) }, data);
  else {
    const last = await repo.find({ where: { sectionId: data.sectionId }, order: { sortOrder: "DESC" }, take: 1 });
    await repo.insert({ ...data, sortOrder: (last[0]?.sortOrder ?? 0) + 10 });
  }
  await audit(staff, "menu.item_saved", data.name, { new: !id, price: data.price, variants: variants.length });
  done();
  return { ok: true };
}

export async function deleteMenuItem(id: string) {
  const staff = await requireStaff("menu.manage");
  const repo = await menuItemRepo();
  const row = await repo.findOneBy({ id: uuid.parse(id) });
  if (!row) return { ok: true };
  await repo.delete({ id: row.id });
  await audit(staff, "menu.item_deleted", row.name, { price: row.price });
  done();
  return { ok: true };
}

/** Quick switches in the list: sold out / hidden. */
export async function setMenuItemFlag(id: string, flag: "available" | "visible", on: boolean) {
  const staff = await requireStaff("menu.manage");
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
    const all = await repo.find({ order: { sortOrder: "ASC", createdAt: "ASC" } });
    await swap(all, key, dir, (rid, sortOrder) => repo.update({ id: rid }, { sortOrder }));
  } else {
    const repo = await menuItemRepo();
    const row = await repo.findOneBy({ id: key });
    if (!row) return { ok: false };
    const all = await repo.find({ where: { sectionId: row.sectionId }, order: { sortOrder: "ASC", createdAt: "ASC" } });
    await swap(all, key, dir, (rid, sortOrder) => repo.update({ id: rid }, { sortOrder }));
  }
  done();
  return { ok: true };
}

async function swap<T extends { id: string }>(all: T[], id: string, dir: -1 | 1, save: (id: string, sortOrder: number) => Promise<unknown>) {
  const i = all.findIndex((r) => r.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= all.length) return;
  [all[i], all[j]] = [all[j], all[i]];
  // renumber the whole list, so equal sort orders can't get stuck
  await Promise.all(all.map((r, k) => save(r.id, (k + 1) * 10)));
}
