import { randomUUID } from "node:crypto";
import { invalidate } from "@api/core/cache";
import { TAGS } from "@api/lib/data/site";
import { coffeeRepo, originRepo, postRepo, settingRepo, teamRepo } from "@api/lib/db";
import { BRAND_TAG } from "@api/lib/content/brand";
import { COPY_TAG } from "@api/lib/content/copy";
import { MEDIA_TAG } from "@api/lib/content/media";
import { requestChange, type Outcome } from "@api/lib/access/approvals";
import type { Staff } from "@api/lib/access/staff";

// Website content changes go through approval. Each "propose" function stores
// the full change as an approval request; the matching "apply" function is
// what runs when a second person approves it.

type Row = Record<string, unknown> & { id?: string };
const plain = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

const KINDS = {
  coffee: { repo: coffeeRepo, tags: [TAGS.coffees], noun: "coffee", label: (d: Row) => en(d.name) || String(d.lotCode ?? "") },
  origin: { repo: originRepo, tags: [TAGS.origins, TAGS.coffees], noun: "region", label: (d: Row) => en(d.name) },
  post: { repo: postRepo, tags: [TAGS.posts], noun: "journal post", label: (d: Row) => en(d.title) },
  team: { repo: teamRepo, tags: [TAGS.team], noun: "team member", label: (d: Row) => String(d.name ?? "") },
} as const;

export type ContentKind = keyof typeof KINDS;
export const CONTENT_KINDS = Object.keys(KINDS) as ContentKind[];

function en(v: unknown) {
  return v && typeof v === "object" && "en" in v ? String((v as { en?: string }).en ?? "") : "";
}

const IGNORED = new Set(["id", "createdAt", "updatedAt", "origin", "coffees"]);

/** Comparable form of a value: empty translations and key order don't count as changes. */
export function normalize(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(normalize);
  if (v && typeof v === "object")
    return Object.fromEntries(
      Object.entries(v)
        .filter(([, x]) => x !== "" && x != null)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, x]) => [k, normalize(x)]),
    );
  return v === "" ? null : (v ?? null);
}
const sameValue = (a: unknown, b: unknown) => JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));

/** Names of the fields that differ between the current record and the proposal. */
export function changedFields(before: Row | null, after: Row) {
  return Object.keys(after).filter((k) => !IGNORED.has(k) && !sameValue(before?.[k], after[k]));
}

const human = (k: string) => k.replace(/([A-Z])/g, " $1").toLowerCase();

async function repoOf(kind: ContentKind) {
  return (await KINDS[kind].repo()) as unknown as {
    findOneBy: (w: object) => Promise<Row | null>;
    save: (r: object) => Promise<Row>;
    create: (r: object) => object;
    update: (w: object, p: object) => Promise<unknown>;
    delete: (w: object) => Promise<unknown>;
  };
}

function tagsFor(kind: ContentKind) {
  for (const t of KINDS[kind].tags) invalidate(t);
}

// ---------- Create / update ----------

export async function proposeSave(staff: Staff, kind: ContentKind, id: string | null, data: Row): Promise<Outcome> {
  const k = KINDS[kind];
  const before = id ? await (await repoOf(kind)).findOneBy({ id }) : null;
  const fields = changedFields(before ? plain(before) : null, data);
  const label = k.label(data) || k.label(before ?? {});
  return requestChange(staff, {
    action: "content.save",
    target: id ? `${kind}:${id}` : `${kind}:new:${String(data.slug ?? randomUUID())}`,
    title: id ? `Update ${k.noun} “${label}”` : `Add ${k.noun} “${label}”`,
    summary: id
      ? fields.length
        ? `Changes ${fields.map(human).join(", ")}.`
        : "No visible changes."
      : `New ${k.noun}${data.published === false ? ", saved as hidden" : ", published on the website"}.`,
    payload: { kind, id, data },
    before: before ? plain(before) : null,
  });
}

export async function applySave(p: { kind: ContentKind; id: string | null; data: Row }) {
  const repo = await repoOf(p.kind);
  if (p.id && !(await repo.findOneBy({ id: p.id }))) throw new Error("The item was deleted after this change was requested.");
  if (typeof p.data.slug === "string") {
    const clash = await repo.findOneBy({ slug: p.data.slug });
    if (clash && clash.id !== p.id) throw new Error(`Another item now uses the address “${p.data.slug}”.`);
  }
  const saved = await repo.save(repo.create(p.id ? { ...p.data, id: p.id } : p.data));
  tagsFor(p.kind);
  return { id: saved.id };
}

// ---------- Small edits (publish, availability, featured) ----------

export async function proposePatch(staff: Staff, kind: ContentKind, id: string, patch: Row): Promise<Outcome> {
  const k = KINDS[kind];
  const before = await (await repoOf(kind)).findOneBy({ id });
  if (!before) throw new Error("That item no longer exists.");
  const parts = Object.entries(patch).map(([key, v]) =>
    key === "published" ? (v ? "publish it" : "hide it from the website") : key === "featured" ? (v ? "feature it" : "stop featuring it") : `set ${human(key)} to “${v}”`,
  );
  return requestChange(staff, {
    action: "content.patch",
    target: `${kind}:${id}`,
    title: `${parts[0][0].toUpperCase()}${parts[0].slice(1)}: ${k.noun} “${k.label(before)}”`,
    summary: `${parts.join(", ")}.`.replace(/^./, (c) => c.toUpperCase()),
    payload: { kind, id, patch },
    before: plain(before),
  });
}

export async function applyPatch(p: { kind: ContentKind; id: string; patch: Row }) {
  const repo = await repoOf(p.kind);
  if (!(await repo.findOneBy({ id: p.id }))) throw new Error("The item was deleted after this change was requested.");
  await repo.update({ id: p.id }, p.patch);
  tagsFor(p.kind);
  return { id: p.id };
}

// ---------- Delete ----------

export async function proposeDelete(staff: Staff, kind: ContentKind, id: string): Promise<Outcome> {
  const k = KINDS[kind];
  const before = await (await repoOf(kind)).findOneBy({ id });
  if (!before) throw new Error("That item no longer exists.");
  return requestChange(staff, {
    action: "content.delete",
    target: `${kind}:${id}`,
    title: `Delete ${k.noun} “${k.label(before)}”`,
    summary: `Removes it from the website and the admin for good.`,
    payload: { kind, id },
    before: plain(before),
  });
}

export async function applyDelete(p: { kind: ContentKind; id: string }) {
  await (await repoOf(p.kind)).delete({ id: p.id });
  tagsFor(p.kind);
  return { id: p.id };
}

// ---------- Settings ----------

export async function proposeSettings(staff: Staff, values: Record<string, unknown>): Promise<Outcome> {
  const rows = await (await settingRepo()).find();
  const before = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const fields = Object.keys(values).filter((k) => !sameValue(before[k], values[k]));
  return requestChange(staff, {
    action: "settings.save",
    target: "settings:site",
    title: "Update website settings",
    summary: fields.length ? `Changes ${fields.join(", ")}.` : "No visible changes.",
    payload: { values },
    before: plain(before),
  });
}

export async function applySettings(p: { values: Record<string, unknown> }) {
  await (await settingRepo()).save(Object.entries(p.values).map(([key, value]) => ({ key, value })));
  invalidate(TAGS.settings);
  return {};
}

// ---------- Page text, photo slots, logo ----------

const SITE_KEYS = /^(copy\.[a-zA-Z]+|media|brand)$/;

export function siteTitle(key: string) {
  if (key === "media") return "Update website photos";
  if (key === "brand") return "Update the logo";
  return `Update page text: ${key.slice(5)}`;
}

/** Asks to replace one site-content row (a text section, the photo slots, or the logo). */
export async function proposeSiteContent(staff: Staff, key: string, value: Record<string, unknown>, label?: string): Promise<Outcome> {
  if (!SITE_KEYS.test(key)) throw new Error("Unknown content.");
  const row = await (await settingRepo()).findOneBy({ key });
  const before = (row?.value ?? {}) as Record<string, unknown>;
  const changed = [...new Set([...Object.keys(before), ...Object.keys(value)])].filter((k) => !sameValue(before[k], value[k]));
  return requestChange(staff, {
    action: "site.save",
    target: `site:${key}`,
    title: label ? `Update page text: ${label}` : siteTitle(key),
    summary: changed.length ? `${changed.length} change${changed.length > 1 ? "s" : ""}.` : "No visible changes.",
    payload: { key, value },
    before: { value: plain(before) },
  });
}

export async function applySiteContent(p: { key: string; value: Record<string, unknown> }) {
  if (!SITE_KEYS.test(p.key)) throw new Error("Unknown content.");
  await (await settingRepo()).save({ key: p.key, value: p.value });
  invalidate(p.key === "media" ? MEDIA_TAG : p.key === "brand" ? BRAND_TAG : COPY_TAG);
  return {};
}
