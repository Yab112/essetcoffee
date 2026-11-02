import "server-only";
import { Brackets } from "typeorm";
import { requireStaff } from "@/lib/access/staff";
import { campaignRepo, campaignSendRepo, getDb, subscriberRepo } from "@/lib/db";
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

/** What the campaign editor needs: preview context per language, lots to pick from, tags in use. */
export async function campaignEditorData() {
  await requireStaff("email.write");
  const [{ baseContext, emailBaseUrl }, { getCoffees }, { tr, LOCALES }, overview] = await Promise.all([
    import("@/lib/email/context"),
    import("@/lib/data/site"),
    import("@/lib/i18n/config"),
    subscriberOverview(),
  ]);
  const contexts = Object.fromEntries(await Promise.all(LOCALES.map(async (l) => [l, await baseContext(l)] as const))) as Record<
    (typeof LOCALES)[number],
    Awaited<ReturnType<typeof baseContext>>
  >;
  const base = emailBaseUrl();
  const coffees = (await getCoffees()).map((c) => {
    const origin = c.origin ? tr(c.origin.name, "en") : "";
    const process = c.process.charAt(0).toUpperCase() + c.process.slice(1);
    const facts = [
      c.cupScore ? { label: "Cup score", value: String(c.cupScore) } : null,
      c.altitudeMin ? { label: "Altitude", value: `${c.altitudeMin.toLocaleString("en")}${c.altitudeMax ? `–${c.altitudeMax.toLocaleString("en")}` : ""} m` } : null,
      c.bagsAvailable ? { label: "Bags", value: `${c.bagsAvailable}${c.bagSize ? ` × ${c.bagSize}` : ""}` } : null,
      c.cropYear ? { label: "Crop", value: c.cropYear } : null,
    ].filter((f): f is { label: string; value: string } => !!f);
    return {
      id: c.id,
      label: `${c.lotCode} · ${tr(c.name, "en")}`,
      block: {
        type: "coffee" as const,
        image: emailImage(c.images[0], base),
        eyebrow: [origin, process, c.grade].filter(Boolean).join(" · "),
        title: tr(c.name, "en"),
        notes: tr(c.notes, "en"),
        body: "",
        facts: facts.slice(0, 4),
        url: `${base}/en/coffees/${c.slug}`,
        cta: "Request a sample",
      },
    };
  });
  return { contexts, coffees, knownTags: overview.tags.map((t) => t.tag), siteUrl: base };
}

/** Absolute, email-sized image URL (Cloudinary images are resized to 1200 px JPEG). */
function emailImage(url: string | undefined, base: string) {
  if (!url) return "";
  if (url.startsWith("/")) return `${base}${url}`;
  if (/^https:\/\/res\.cloudinary\.com\/.+\/upload\//.test(url) && !/\/upload\/[^/]*w_\d/.test(url))
    return url.replace("/upload/", "/upload/f_jpg,q_auto,w_1200,c_limit/");
  return url;
}
