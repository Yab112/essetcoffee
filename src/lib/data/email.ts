import "server-only";
import { connection } from "next/server";
import { Brackets } from "typeorm";
import { requireStaff } from "@/lib/access/staff";
import { campaignRepo, campaignSendRepo, emailGroupRepo, emailTemplateRepo, getDb, subscriberRepo } from "@/lib/db";
import { parseBlocks } from "@/lib/email/blocks";
import { pageUrl, type LinkOptions, type SitePage } from "@/lib/email/links";
import { builtInDesigns, type EmailDesign, type EventPick, type LotPick, type PersonPick, type RegionPick } from "@/lib/email/templates";
import { SUBSCRIBER_STATUSES, type SubscriberStatus } from "@/lib/db/email-entities";
import { isLocale } from "@/lib/i18n/config";

// Admin reads for email marketing. Always fresh, always behind requireStaff().

const plain = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const SUBSCRIBER_PAGE_SIZE = 50;

export type SubscriberFilters = { q?: string; status?: SubscriberStatus; tag?: string; locale?: string; page: number };

export function parseSubscriberFilters(params: Record<string, string | string[] | undefined>): SubscriberFilters {
  const one = (k: string) => {
    const v = params[k];
    return (Array.isArray(v) ? v[0] : v) || undefined;
  };
  const status = one("status") as SubscriberStatus | undefined;
  const locale = one("locale");
  return {
    q: one("q")?.trim().slice(0, 100) || undefined,
    status: status && SUBSCRIBER_STATUSES.includes(status) ? status : undefined,
    tag: one("tag")?.slice(0, 40),
    locale: isLocale(locale) ? locale : undefined,
    page: Math.max(1, Number(one("page")) || 1),
  };
}

function subscriberQuery(f: Omit<SubscriberFilters, "page">) {
  return subscriberRepo().then((repo) => {
    const qb = repo.createQueryBuilder("s");
    if (f.status) qb.andWhere("s.status = :status", { status: f.status });
    if (f.locale) qb.andWhere("s.locale = :locale", { locale: f.locale });
    if (f.tag) qb.andWhere(":tag = ANY(s.tags)", { tag: f.tag });
    if (f.q) {
      const term = `%${f.q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
      qb.andWhere(new Brackets((w) => w.where("s.email ILIKE :term", { term }).orWhere("s.name ILIKE :term", { term }).orWhere("s.company ILIKE :term", { term })));
    }
    return qb;
  });
}

export async function adminListSubscribers(f: SubscriberFilters) {
  await requireStaff("email.view");
  const qb = await subscriberQuery(f);
  const [rows, total] = await qb
    .orderBy("s.createdAt", "DESC")
    .skip((f.page - 1) * SUBSCRIBER_PAGE_SIZE)
    .take(SUBSCRIBER_PAGE_SIZE)
    .getManyAndCount();
  return { rows: plain(rows), total, pages: Math.max(1, Math.ceil(total / SUBSCRIBER_PAGE_SIZE)) };
}

/** Everything matching the filters, for CSV export (checked by the caller). */
export async function exportSubscribers(f: Omit<SubscriberFilters, "page">) {
  await requireStaff("email.export");
  const qb = await subscriberQuery(f);
  return qb.orderBy("s.createdAt", "ASC").getMany();
}

/** Counts per status and every tag in use, for filters and the header. */
export async function subscriberOverview() {
  await requireStaff("email.view");
  const db = await getDb();
  const [byStatus, tags] = await Promise.all([
    db.query(`SELECT status, count(*)::int AS n FROM email_subscribers GROUP BY status`) as Promise<{ status: string; n: number }[]>,
    db.query(`SELECT t AS tag, count(*)::int AS n FROM email_subscribers, unnest(tags) AS t WHERE status = 'active' GROUP BY t ORDER BY n DESC, t LIMIT 100`) as Promise<{ tag: string; n: number }[]>,
  ]);
  const counts = Object.fromEntries(SUBSCRIBER_STATUSES.map((s) => [s, byStatus.find((r) => r.status === s)?.n ?? 0])) as Record<SubscriberStatus, number>;
  return { counts, total: byStatus.reduce((a, r) => a + r.n, 0), tags };
}

export async function adminListCampaigns() {
  await requireStaff("email.view");
  return plain(await (await campaignRepo()).find({ order: { updatedAt: "DESC" }, take: 200 }));
}

export async function adminGetCampaign(id: string) {
  await requireStaff("email.view");
  if (!UUID.test(id)) return null;
  const row = await (await campaignRepo()).findOneBy({ id });
  return row ? plain(row) : null;
}

/** Recent failures for a campaign, to show what went wrong. */
export async function campaignFailures(id: string) {
  await requireStaff("email.view");
  if (!UUID.test(id)) return [];
  return plain(
    await (await campaignSendRepo()).find({
      where: { campaignId: id, status: "failed" },
      order: { createdAt: "DESC" },
      take: 20,
      select: { id: true, email: true, error: true, attempts: true },
    }),
  );
}

/** Groups (subscriber tags) with readable names and how many subscribed people are in each. */
export async function emailGroups() {
  await requireStaff("email.view");
  const db = await getDb();
  const [counts, named] = await Promise.all([
    db.query(`SELECT t AS key, count(*) FILTER (WHERE status = 'active')::int AS n, count(*)::int AS everyone FROM email_subscribers, unnest(tags) AS t GROUP BY t`) as Promise<{ key: string; n: number; everyone: number }[]>,
    emailGroupRepo().then((r) => r.find()),
  ]);
  const keys = new Set([...counts.map((c) => c.key), ...named.map((g) => g.key)]);
  return [...keys]
    .map((key) => {
      const c = counts.find((x) => x.key === key);
      return { key, label: named.find((g) => g.key === key)?.label ?? groupLabel(key), count: c?.n ?? 0, everyone: c?.everyone ?? 0 };
    })
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

/** "middle-east" → "Middle east" for groups made before groups had names. */
export const groupLabel = (key: string) => {
  const s = key.replace(/[-_]+/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export type EditorData = Awaited<ReturnType<typeof campaignEditorData>>;

/** What the campaign builder needs: preview context per language, lots, pages to link to, people, groups. */
export async function campaignEditorData() {
  await requireStaff("email.write");
  // Templates use today's date (the season, upcoming exhibitions).
  await connection();
  const [{ baseContext, emailBaseUrl }, site, { tr, LOCALES }, { defaultFrom }, groups, db] = await Promise.all([
    import("@/lib/email/context"),
    import("@/lib/data/site"),
    import("@/lib/i18n/config"),
    import("@/lib/mail"),
    emailGroups(),
    getDb(),
  ]);
  const [contexts, coffees, origins, posts, team, settings, from, byLocale, templates] = await Promise.all([
    Promise.all(LOCALES.map(async (l) => [l, await baseContext(l)] as const)).then(
      (e) => Object.fromEntries(e) as Record<(typeof LOCALES)[number], Awaited<ReturnType<typeof baseContext>>>,
    ),
    site.getCoffees(),
    site.getOrigins(),
    site.getPosts(),
    site.getTeam(),
    site.getSettings(),
    defaultFrom("marketing"),
    db.query(`SELECT locale, count(*)::int AS n FROM email_subscribers WHERE status = 'active' GROUP BY locale`) as Promise<{ locale: string; n: number }[]>,
    emailTemplateRepo().then((r) => r.find({ order: { updatedAt: "DESC" }, take: 50 })),
  ]);
  const base = emailBaseUrl();
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const alt = (a: number | null, b: number | null) => (a || b ? `${[a, b].filter(Boolean).map((n) => n!.toLocaleString("en")).join("–")}\u00a0m` : "");

  const lots: LotPick[] = coffees.map((c) => {
    const origin = c.origin ? tr(c.origin.name, "en") : "";
    const url = `${base}/en/coffees/${c.slug}`;
    const facts = [
      c.cupScore ? { label: "Cup score", value: String(c.cupScore) } : null,
      c.altitudeMin ? { label: "Altitude", value: alt(c.altitudeMin, c.altitudeMax) } : null,
      c.bagsAvailable ? { label: "Bags", value: `${c.bagsAvailable}${c.bagSize ? ` × ${c.bagSize}` : ""}` } : null,
      c.cropYear ? { label: "Crop", value: c.cropYear } : null,
    ].filter((f): f is { label: string; value: string } => !!f);
    const image = emailImage(c.images[0], base);
    return {
      id: c.id,
      label: `${c.lotCode} · ${tr(c.name, "en")}`,
      featured: c.featured,
      image,
      row: { lotCode: c.lotCode, name: tr(c.name, "en"), notes: tr(c.notes, "en"), region: origin, process: cap(c.process), grade: c.grade, altitude: alt(c.altitudeMin, c.altitudeMax), url },
      block: {
        type: "coffee" as const,
        image,
        eyebrow: [origin, cap(c.process), c.grade].filter(Boolean).join(" · "),
        title: tr(c.name, "en"),
        notes: tr(c.notes, "en"),
        body: "",
        facts: facts.slice(0, 4),
        url,
        cta: "Request a sample",
      },
    };
  });

  const pages: SitePage[] = [
    { path: "/", label: "Home page", kind: "", group: "Main pages" },
    { path: "/coffees", label: "Offer list", kind: "(all coffees)", group: "Main pages" },
    { path: "/contact?type=sample", label: "Request samples", kind: "form", group: "Main pages" },
    { path: "/contact?type=quote", label: "Ask for a quote", kind: "form", group: "Main pages" },
    { path: "/contact?type=meeting", label: "Book a meeting", kind: "form", group: "Main pages" },
    { path: "/contact", label: "Contact", kind: "page", group: "Main pages" },
    { path: "/about", label: "About us", kind: "page", group: "Main pages" },
    { path: "/origins", label: "Regions", kind: "page", group: "Main pages" },
    { path: "/quality", label: "Quality", kind: "page", group: "Main pages" },
    { path: "/export", label: "Export and shipping", kind: "page", group: "Main pages" },
    { path: "/journal", label: "Journal", kind: "page", group: "Main pages" },
    ...coffees.map((c) => ({ path: `/coffees/${c.slug}`, label: `${tr(c.name, "en")} (${c.lotCode})`, kind: "lot page", group: "Coffees" as const })),
    ...origins.map((o) => ({ path: `/origins/${o.slug}`, label: tr(o.name, "en"), kind: "region page", group: "Regions" as const })),
    ...posts.map((p) => ({ path: `/journal/${p.slug}`, label: tr(p.title, "en"), kind: "journal post", group: "Journal" as const })),
  ];
  const links: LinkOptions = { base, pages, email: settings.contact.email, whatsapp: settings.contact.whatsapp || settings.contact.phone };

  const people: PersonPick[] = team.map((m) => ({
    id: m.id,
    name: m.name,
    role: tr(m.role, "en"),
    phone: m.phone ?? "",
    whatsapp: "",
    email: m.email ?? "",
    photo: emailImage(m.photo ?? undefined, base),
  }));
  const fmtDay = (d: string | null) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "");
  const events: EventPick[] = posts
    .filter((p) => p.kind === "exhibition")
    .map((p) => {
      const [city, ...rest] = (p.location ?? "").split(",").map((s) => s.trim());
      return { id: p.id, name: tr(p.title, "en"), dates: fmtDay(p.eventDate), city: [city, ...rest].filter(Boolean).join(", "), venue: "", url: `${base}/en/journal/${p.slug}`, image: emailImage(p.cover ?? undefined, base) };
    });
  const regions: RegionPick[] = origins.map((o) => ({ slug: o.slug, name: tr(o.name, "en"), summary: tr(o.summary, "en"), image: emailImage(o.image ?? undefined, base), url: `${base}/en/origins/${o.slug}` }));

  const today = new Date().toISOString().slice(0, 10);
  const upcoming = posts.filter((p) => p.kind === "exhibition" && (p.eventDate ?? "") >= today).at(-1);
  const designs = builtInDesigns({
    page: (path) => pageUrl(links, "en", path),
    lots,
    regions,
    event: upcoming ? (events.find((e) => e.id === upcoming.id) ?? null) : null,
    person: people.find((p) => p.email || p.photo) ?? people[0] ?? null,
    siteEmail: settings.contact.email,
    year: new Date().getFullYear(),
  });
  const saved: EmailDesign[] = templates.map((t) => ({
    key: t.id,
    name: t.name,
    description: t.description || `Saved by ${t.createdByName ?? "a colleague"}`,
    subject: t.subject,
    preheader: t.preheader,
    blocks: parseBlocks(t.blocks),
    saved: true,
  }));

  const fromName = /^"?([^"<]+)"?\s*</.exec(from)?.[1]?.trim() || from;
  return {
    contexts,
    lots,
    links,
    people,
    events,
    groups,
    localeCounts: Object.fromEntries(byLocale.map((r) => [r.locale, r.n])) as Record<string, number>,
    designs,
    saved,
    sender: { name: fromName, address: /<([^>]+)>/.exec(from)?.[1] ?? from },
    siteUrl: base,
  };
}

/** Absolute, email-sized image URL (Cloudinary images are resized to 1200 px JPEG). */
function emailImage(url: string | undefined, base: string) {
  if (!url) return "";
  if (url.startsWith("/")) return `${base}${url}`;
  if (/^https:\/\/res\.cloudinary\.com\/.+\/upload\//.test(url) && !/\/upload\/[^/]*w_\d/.test(url))
    return url.replace("/upload/", "/upload/f_jpg,q_auto,w_1200,c_limit/");
  return url;
}
