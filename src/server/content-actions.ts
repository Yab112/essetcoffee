"use server";

import { createHash } from "node:crypto";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { TAGS } from "@/lib/data/site";
import { coffeeRepo, inquiryRepo, originRepo, postRepo, settingRepo, teamRepo } from "@/lib/db";
import {
  COFFEE_PROCESSES,
  COFFEE_STATUSES,
  COFFEE_TIERS,
  INQUIRY_STATUSES,
  POST_KINDS,
} from "@/lib/db/content-entities";
import { LOCALES, type Localized } from "@/lib/i18n/config";

// Admin mutations for website content. Each save updates the cache tag the
// public pages read, so the site shows the change on the very next request.

export type SaveState = { ok?: boolean; id?: string; error?: string; issues?: Record<string, string> } | undefined;

// ---------- FormData helpers ----------

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const opt = (f: FormData, k: string) => str(f, k) || null;
const int = (f: FormData, k: string) => {
  const v = str(f, k).replace(/[,\s]/g, "");
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : null;
};
const num = (f: FormData, k: string) => {
  const v = str(f, k).replace(",", ".");
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const bool = (f: FormData, k: string) => f.get(k) === "on" || f.get(k) === "true";
const list = (f: FormData, k: string) =>
  str(f, k)
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);
const json = <T,>(f: FormData, k: string, fallback: T): T => {
  try {
    return JSON.parse(str(f, k) || "null") ?? fallback;
  } catch {
    return fallback;
  }
};
function localized(f: FormData, k: string): Localized {
  const out: Localized = {};
  for (const l of LOCALES) {
    const v = str(f, `${k}.${l}`);
    if (v) out[l] = v;
  }
  return out;
}
const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);

const urlList = z.array(z.string().url().max(600)).max(20);
const fail = (error: string, issues?: Record<string, string>): SaveState => ({ error, issues });

function issuesOf(err: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of err.issues) out[i.path.join(".")] ??= i.message;
  return out;
}

async function uniqueSlugError(repo: { findOneBy: (w: object) => Promise<{ id: string } | null> }, slug: string, id: string | null) {
  const clash = await repo.findOneBy({ slug });
  return clash && clash.id !== id ? fail("That URL slug is already used.", { slug: "Already in use" }) : null;
}

// ---------- Coffees ----------

const coffeeSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{2,100}$/, "Use lowercase letters, numbers and dashes"),
  lotCode: z.string().min(2, "Required").max(40),
  name: z.object({ en: z.string().min(2, "English name is required") }).passthrough(),
  originId: z.uuid().nullable(),
  process: z.enum(COFFEE_PROCESSES),
  grade: z.string().min(1, "Required").max(16),
  tier: z.enum(COFFEE_TIERS),
  status: z.enum(COFFEE_STATUSES),
  images: urlList,
});

export async function saveCoffee(_: SaveState, f: FormData): Promise<SaveState> {
  await requireAdmin();
  const id = opt(f, "id");
  const name = localized(f, "name");
  const data = {
    slug: str(f, "slug") || slugify(name.en ?? ""),
    lotCode: str(f, "lotCode").toUpperCase(),
    name,
    originId: opt(f, "originId"),
    locality: opt(f, "locality"),
    process: str(f, "process"),
    grade: str(f, "grade").toUpperCase(),
    tier: str(f, "tier"),
    altitudeMin: int(f, "altitudeMin"),
    altitudeMax: int(f, "altitudeMax"),
    varieties: opt(f, "varieties"),
    cupScore: num(f, "cupScore"),
    notes: localized(f, "notes"),
    description: localized(f, "description"),
    cropYear: opt(f, "cropYear"),
    bagSize: opt(f, "bagSize"),
    bagsAvailable: int(f, "bagsAvailable"),
    status: str(f, "status"),
    certifications: list(f, "certifications"),
    images: json<string[]>(f, "images", []),
    featured: bool(f, "featured"),
    published: bool(f, "published"),
    sortOrder: int(f, "sortOrder") ?? 0,
  };
  const parsed = coffeeSchema.safeParse(data);
  if (!parsed.success) return fail("Please fix the highlighted fields.", issuesOf(parsed.error));

  const repo = await coffeeRepo();
  const clash = await uniqueSlugError(repo, data.slug, id);
  if (clash) return clash;

  const row = id ? { ...data, id } : data;
  const saved = await repo.save(repo.create(row as never));
  updateTag(TAGS.coffees);
  return { ok: true, id: (saved as unknown as { id: string }).id };
}

export async function setCoffeeFlags(id: string, patch: { published?: boolean; featured?: boolean; status?: string }) {
  await requireAdmin();
  const safe = z
    .object({ published: z.boolean().optional(), featured: z.boolean().optional(), status: z.enum(COFFEE_STATUSES).optional() })
    .parse(patch);
  await (await coffeeRepo()).update({ id: z.uuid().parse(id) }, safe);
  updateTag(TAGS.coffees);
  refresh();
}

export async function deleteCoffee(id: string) {
  await requireAdmin();
  await (await coffeeRepo()).delete({ id: z.uuid().parse(id) });
  updateTag(TAGS.coffees);
}

// ---------- Origins ----------

const originSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{2,80}$/, "Use lowercase letters, numbers and dashes"),
  name: z.object({ en: z.string().min(2, "English name is required") }).passthrough(),
  harvestMonths: z.array(z.number().int().min(1).max(12)),
  image: z.string().url().max(600).nullable(),
  keyAreas: z.string().max(240).nullable(),
  varieties: z.string().max(240).nullable(),
  grades: z.string().max(40).nullable(),
  rainfall: z.string().max(40).nullable(),
  // Ethiopia's bounding box, so a typo cannot put a region in the sea.
  lat: z.number().min(3).max(15).nullable(),
  lng: z.number().min(33).max(48).nullable(),
});

/** A 1–5 rating, or null when left empty. */
const scale = (f: FormData, k: string) => {
  const n = int(f, k);
  return n == null ? null : Math.min(5, Math.max(1, n));
};

export async function saveOrigin(_: SaveState, f: FormData): Promise<SaveState> {
  await requireAdmin();
  const id = opt(f, "id");
  const name = localized(f, "name");
  const data = {
    slug: str(f, "slug") || slugify(name.en ?? ""),
    name,
    summary: localized(f, "summary"),
    story: localized(f, "story"),
    profile: localized(f, "profile"),
    altitudeMin: int(f, "altitudeMin"),
    altitudeMax: int(f, "altitudeMax"),
    harvestMonths: f
      .getAll("harvestMonths")
      .map((m) => Number(m))
      .filter((m) => m >= 1 && m <= 12),
    zone: localized(f, "zone"),
    keyAreas: opt(f, "keyAreas"),
    varieties: opt(f, "varieties"),
    processes: f.getAll("processes").map(String).filter((p) => (COFFEE_PROCESSES as readonly string[]).includes(p)),
    grades: opt(f, "grades"),
    soil: localized(f, "soil"),
    rainfall: opt(f, "rainfall"),
    acidity: scale(f, "acidity"),
    body: scale(f, "body"),
    sweetness: scale(f, "sweetness"),
    bestFor: localized(f, "bestFor"),
    ourWork: localized(f, "ourWork"),
    lat: num(f, "lat"),
    lng: num(f, "lng"),
    image: json<string[]>(f, "image", [])[0] ?? null,
    published: bool(f, "published"),
    sortOrder: int(f, "sortOrder") ?? 0,
  };
  const parsed = originSchema.safeParse(data);
  if (!parsed.success) return fail("Please fix the highlighted fields.", issuesOf(parsed.error));
  const repo = await originRepo();
  const clash = await uniqueSlugError(repo, data.slug, id);
  if (clash) return clash;
  const saved = await repo.save(repo.create((id ? { ...data, id } : data) as never));
  updateTag(TAGS.origins);
  updateTag(TAGS.coffees);
  return { ok: true, id: (saved as unknown as { id: string }).id };
}

export async function deleteOrigin(id: string) {
  await requireAdmin();
  await (await originRepo()).delete({ id: z.uuid().parse(id) });
  updateTag(TAGS.origins);
  updateTag(TAGS.coffees);
}

// ---------- Journal ----------

const postSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{2,120}$/, "Use lowercase letters, numbers and dashes"),
  kind: z.enum(POST_KINDS),
  title: z.object({ en: z.string().min(2, "English title is required") }).passthrough(),
  eventDate: z.iso.date().nullable(),
  cover: z.string().url().max(600).nullable(),
  gallery: urlList,
});

export async function savePost(_: SaveState, f: FormData): Promise<SaveState> {
  await requireAdmin();
  const id = opt(f, "id");
  const title = localized(f, "title");
  const data = {
    slug: str(f, "slug") || slugify(title.en ?? ""),
    kind: str(f, "kind"),
    title,
    excerpt: localized(f, "excerpt"),
    body: localized(f, "body"),
    location: opt(f, "location"),
    eventDate: opt(f, "eventDate"),
    cover: json<string[]>(f, "cover", [])[0] ?? null,
    gallery: json<string[]>(f, "gallery", []),
    published: bool(f, "published"),
  };
  const parsed = postSchema.safeParse(data);
  if (!parsed.success) return fail("Please fix the highlighted fields.", issuesOf(parsed.error));
  const repo = await postRepo();
  const clash = await uniqueSlugError(repo, data.slug, id);
  if (clash) return clash;
  const saved = await repo.save(repo.create((id ? { ...data, id } : data) as never));
  updateTag(TAGS.posts);
  return { ok: true, id: (saved as unknown as { id: string }).id };
}

export async function deletePost(id: string) {
  await requireAdmin();
  await (await postRepo()).delete({ id: z.uuid().parse(id) });
  updateTag(TAGS.posts);
}

// ---------- Team ----------

export async function saveTeamMember(_: SaveState, f: FormData): Promise<SaveState> {
  await requireAdmin();
  const id = opt(f, "id");
  const data = {
    name: str(f, "name"),
    role: localized(f, "role"),
    bio: localized(f, "bio"),
    markets: opt(f, "markets"),
    email: opt(f, "email"),
    phone: opt(f, "phone"),
    photo: json<string[]>(f, "photo", [])[0] ?? null,
    published: bool(f, "published"),
    sortOrder: int(f, "sortOrder") ?? 0,
  };
  const parsed = z
    .object({ name: z.string().min(2, "Required").max(120), email: z.email().nullable(), photo: z.string().url().nullable() })
    .safeParse(data);
  if (!parsed.success) return fail("Please fix the highlighted fields.", issuesOf(parsed.error));
  const repo = await teamRepo();
  const saved = await repo.save(repo.create((id ? { ...data, id } : data) as never));
  updateTag(TAGS.team);
  return { ok: true, id: (saved as unknown as { id: string }).id };
}

export async function deleteTeamMember(id: string) {
  await requireAdmin();
  await (await teamRepo()).delete({ id: z.uuid().parse(id) });
  updateTag(TAGS.team);
}

// ---------- Settings ----------

export async function saveSettings(_: SaveState, f: FormData): Promise<SaveState> {
  await requireAdmin();
  const offices = [0, 1, 2, 3]
    .map((i) => ({ city: str(f, `office.${i}.city`), country: str(f, `office.${i}.country`), address: str(f, `office.${i}.address`) }))
    .filter((o) => o.city);
  const contact = {
    email: str(f, "email"),
    phone: str(f, "phone"),
    whatsapp: str(f, "whatsapp"),
    calendly: str(f, "calendly"),
    offices,
  };
  const social = Object.fromEntries(
    ["facebook", "instagram", "linkedin", "youtube", "tiktok"].map((k) => [k, str(f, `social.${k}`)]).filter(([, v]) => v),
  );
  const facts = {
    tradingSince: int(f, "tradingSince") ?? 2004,
    coffeeSince: int(f, "coffeeSince") ?? 2020,
    farmHectares: int(f, "farmHectares") ?? 0,
    farmAltitude: str(f, "farmAltitude"),
    markets: str(f, "markets"),
  };
  const check = z
    .object({ email: z.email("Enter a valid email"), social: z.record(z.string(), z.string().url("Must be a full URL")) })
    .safeParse({ email: contact.email, social });
  if (!check.success) return fail("Please fix the highlighted fields.", issuesOf(check.error));

  const repo = await settingRepo();
  await repo.save([
    { key: "contact", value: contact },
    { key: "social", value: social },
    { key: "facts", value: facts },
  ]);
  updateTag(TAGS.settings);
  return { ok: true };
}

// ---------- Inquiries ----------

const inquiryPatch = z.object({
  status: z.enum(INQUIRY_STATUSES).optional(),
  starred: z.boolean().optional(),
  adminNote: z.string().max(4000).nullable().optional(),
});

export async function updateInquiry(id: string, patch: z.infer<typeof inquiryPatch>) {
  await requireAdmin();
  await (await inquiryRepo()).update({ id: z.uuid().parse(id) }, inquiryPatch.parse(patch));
  refresh();
}

export async function deleteInquiry(id: string) {
  await requireAdmin();
  await (await inquiryRepo()).delete({ id: z.uuid().parse(id) });
}

// ---------- Image upload (Cloudinary, signed) ----------

export async function uploadImage(f: FormData): Promise<{ url?: string; error?: string }> {
  await requireAdmin();
  const cfg = process.env.CLOUDINARY_URL; // cloudinary://API_KEY:API_SECRET@CLOUD_NAME
  const m = cfg?.match(/^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/);
  if (!m) return { error: "Uploads are not set up yet. Add CLOUDINARY_URL, or paste an image URL." };
  const file = f.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "No file selected." };
  if (file.size > 15 * 1024 * 1024) return { error: "Images must be under 15 MB." };
  if (!/^image\//.test(file.type)) return { error: "Only image files can be uploaded." };

  const [, key, secret, cloud] = m;
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const folder = "eset";
  const signature = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${secret}`).digest("hex");
  const body = new FormData();
  body.set("file", file);
  body.set("api_key", key);
  body.set("timestamp", timestamp);
  body.set("folder", folder);
  body.set("signature", signature);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body });
  const out = (await res.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } };
  if (!res.ok || !out.secure_url) return { error: out.error?.message ?? "Upload failed." };
  return { url: out.secure_url };
}

export async function uploadsEnabled() {
  await requireAdmin();
  return /^cloudinary:\/\//.test(process.env.CLOUDINARY_URL ?? "");
}
