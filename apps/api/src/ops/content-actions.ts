import { createHash } from "node:crypto";
import { sendInquiryReply } from "@api/lib/email/inquiry-reply";
import { refresh } from "@api/core/context";
import { z } from "zod";
import type { Outcome } from "@api/lib/access/approvals";
import { proposeDelete, proposePatch, proposeSave, proposeSettings } from "@api/lib/access/content-changes";
import { AccessError, requireStaff } from "@api/lib/access/staff";
import { coffeeRepo, inquiryRepo, originRepo, postRepo } from "@api/lib/db";
import {
  COFFEE_PROCESSES,
  COFFEE_STATUSES,
  COFFEE_TIERS,
  INQUIRY_STATUSES,
  POST_KINDS,
} from "@api/lib/db/content-entities";
import { LOCALES, type Localized } from "@eset/shared/i18n/config";

// Admin mutations for website content. Each save updates the cache tag the
// public pages read, so the site shows the change on the very next request.

export type SaveState =
  | { ok?: boolean; id?: string; error?: string; issues?: Record<string, string>; pending?: boolean; message?: string }
  | undefined;

/** What a form shows after asking for a change: it waits for a second person. */
function proposed(o: Outcome): SaveState {
  if (o.kind === "waived") return { ok: true, id: (o.result.id as string) ?? undefined, message: "Saved." };
  return {
    ok: true,
    pending: true,
    message: o.replaced
      ? "Your earlier waiting change was replaced with this version. It goes live once someone approves it."
      : "Sent for approval. It goes live once a second person approves it.",
  };
}

/** Turns permission and rule errors into a form message instead of a crash. */
async function guarded(run: () => Promise<SaveState>): Promise<SaveState> {
  try {
    return await run();
  } catch (err) {
    if (err instanceof AccessError || (err instanceof Error && !("digest" in err))) return { error: err.message };
    throw err;
  }
}

export type ActionResult = { ok: true; pending?: boolean; message: string } | { ok: false; error: string };

async function guardedAction(run: () => Promise<Outcome>): Promise<ActionResult> {
  try {
    const o = await run();
    const st = proposed(o);
    return { ok: true, pending: st?.pending, message: st?.message ?? "Done." };
  } catch (err) {
    if (err instanceof AccessError || (err instanceof Error && !("digest" in err))) return { ok: false, error: err.message };
    throw err;
  }
}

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

/** "linkedin.com/company/eset" → "https://linkedin.com/company/eset": staff may paste addresses without the https part. */
const webAddress = (v: string) => (v && !/^[a-z][a-z0-9+.-]*:/i.test(v) ? `https://${v.replace(/^\/+/, "")}` : v);

const urlList = z.array(z.string().url().max(600)).max(20);
const fail = (error: string, issues?: Record<string, string>): SaveState => ({ error, issues });

function issuesOf(err: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of err.issues) out[i.path.join(".")] ??= i.message;
  return out;
}

async function uniqueSlugError(repo: { findOneBy: (w: object) => Promise<{ id: string } | null> }, slug: string, id: string | null) {
  const clash = await repo.findOneBy({ slug });
  return clash && clash.id !== id
    ? fail("Another page already has this web address. Change it under “Web address (advanced)”.", { slug: "Another page already uses this address. Add a word or a year to make it different." })
    : null;
}

// ---------- Coffees ----------

const coffeeSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{2,100}$/, "Use only small letters, numbers and dashes in the web address"),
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
  const staff = await requireStaff("content.edit");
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

  return guarded(async () => proposed(await proposeSave(staff, "coffee", id, data)));
}

export async function setCoffeeFlags(id: string, patch: { published?: boolean; featured?: boolean; status?: string }): Promise<ActionResult> {
  const staff = await requireStaff("content.edit");
  const safe = z
    .object({ published: z.boolean().optional(), featured: z.boolean().optional(), status: z.enum(COFFEE_STATUSES).optional() })
    .parse(patch);
  const res = await guardedAction(() => proposePatch(staff, "coffee", z.uuid().parse(id), safe));
  refresh();
  return res;
}

export async function deleteCoffee(id: string): Promise<ActionResult> {
  const staff = await requireStaff("content.edit");
  return guardedAction(() => proposeDelete(staff, "coffee", z.uuid().parse(id)));
}

// ---------- Origins ----------

const originSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{2,80}$/, "Use only small letters, numbers and dashes in the web address"),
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
  const staff = await requireStaff("content.edit");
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
  return guarded(async () => proposed(await proposeSave(staff, "origin", id, data)));
}

export async function deleteOrigin(id: string): Promise<ActionResult> {
  const staff = await requireStaff("content.edit");
  return guardedAction(() => proposeDelete(staff, "origin", z.uuid().parse(id)));
}

// ---------- Journal ----------

const postSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{2,120}$/, "Use only small letters, numbers and dashes in the web address"),
  kind: z.enum(POST_KINDS),
  title: z.object({ en: z.string().min(2, "English title is required") }).passthrough(),
  eventDate: z.iso.date().nullable(),
  cover: z.string().url().max(600).nullable(),
  gallery: urlList,
});

export async function savePost(_: SaveState, f: FormData): Promise<SaveState> {
  const staff = await requireStaff("content.edit");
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
  return guarded(async () => proposed(await proposeSave(staff, "post", id, data)));
}

export async function deletePost(id: string): Promise<ActionResult> {
  const staff = await requireStaff("content.edit");
  return guardedAction(() => proposeDelete(staff, "post", z.uuid().parse(id)));
}

// ---------- Team ----------

export async function saveTeamMember(_: SaveState, f: FormData): Promise<SaveState> {
  const staff = await requireStaff("content.edit");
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
  return guarded(async () => proposed(await proposeSave(staff, "team", id, data)));
}

export async function deleteTeamMember(id: string): Promise<ActionResult> {
  const staff = await requireStaff("content.edit");
  return guardedAction(() => proposeDelete(staff, "team", z.uuid().parse(id)));
}

// ---------- Settings ----------

export async function saveSettings(_: SaveState, f: FormData): Promise<SaveState> {
  const staff = await requireStaff("settings.edit");
  const offices = [0, 1, 2, 3]
    .map((i) => ({ city: str(f, `office.${i}.city`), country: str(f, `office.${i}.country`), address: str(f, `office.${i}.address`) }))
    .filter((o) => o.city);
  const contact = {
    email: str(f, "email"),
    phone: str(f, "phone"),
    whatsapp: str(f, "whatsapp"),
    calendly: webAddress(str(f, "calendly")),
    offices,
  };
  const social = Object.fromEntries(
    ["facebook", "instagram", "linkedin", "youtube", "tiktok"].map((k) => [k, webAddress(str(f, `social.${k}`))]).filter(([, v]) => v),
  );
  const facts = {
    tradingSince: int(f, "tradingSince") ?? 2004,
    coffeeSince: int(f, "coffeeSince") ?? 2020,
    farmHectares: int(f, "farmHectares") ?? 0,
    farmAltitude: str(f, "farmAltitude"),
    markets: str(f, "markets"),
  };
  const check = z
    .object({ email: z.email("Enter a valid email"), social: z.record(z.string(), z.string().url("This doesn’t look like a web address. Copy it from the address bar of the page.")) })
    .safeParse({ email: contact.email, social });
  if (!check.success) return fail("Please fix the highlighted fields.", issuesOf(check.error));

  return guarded(async () => proposed(await proposeSettings(staff, { contact, social, facts })));
}

// ---------- Inquiries ----------

const inquiryPatch = z.object({
  status: z.enum(INQUIRY_STATUSES).optional(),
  starred: z.boolean().optional(),
  adminNote: z.string().max(4000).nullable().optional(),
});

export async function updateInquiry(id: string, patch: z.infer<typeof inquiryPatch>) {
  await requireStaff("inquiries.manage");
  await (await inquiryRepo()).update({ id: z.uuid().parse(id) }, inquiryPatch.parse(patch));
  refresh();
}

/** Sends the automatic confirmation email to the buyer again (e.g. after email was set up). */
export async function resendInquiryReply(id: string): Promise<{ ok: boolean; status: string | null }> {
  await requireStaff("inquiries.manage");
  const inq = await (await inquiryRepo()).findOneBy({ id: z.uuid().parse(id) });
  if (!inq) return { ok: false, status: null };
  const status = await sendInquiryReply(inq);
  refresh();
  return { ok: status !== "failed", status };
}

export async function deleteInquiry(id: string) {
  await requireStaff("inquiries.delete");
  await (await inquiryRepo()).delete({ id: z.uuid().parse(id) });
}

// ---------- Image upload (Cloudinary, signed) ----------

/** Parsed CLOUDINARY_URL (cloudinary://API_KEY:API_SECRET@CLOUD_NAME), or null. */
function cloudinaryConfig() {
  const m = process.env.CLOUDINARY_URL?.match(/^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/);
  return m ? { key: m[1], secret: m[2], cloud: m[3] } : null;
}

/**
 * A short-lived signature so the browser can upload a photo straight to
 * Cloudinary. The file never passes through our server (no body-size limits,
 * real progress), and the API secret never leaves it. Cloudinary rejects a
 * signature after about an hour.
 */
export async function signUpload(): Promise<
  { ok: true; cloud: string; key: string; timestamp: string; folder: string; signature: string } | { ok: false; error: string }
> {
  const staff = await requireStaff();
  if (!staff.permissions.some((p) => p === "content.edit" || p === "settings.edit" || p === "email.write" || p === "menu.manage"))
    return { ok: false, error: "You don’t have permission to upload photos." };
  const cfg = cloudinaryConfig();
  if (!cfg) return { ok: false, error: "Photo uploads are not set up yet: add CLOUDINARY_URL to the environment." };
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const folder = "eset";
  const signature = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${cfg.secret}`).digest("hex");
  return { ok: true, cloud: cfg.cloud, key: cfg.key, timestamp, folder, signature };
}

export async function uploadsEnabled() {
  await requireStaff();
  return cloudinaryConfig() !== null;
}
