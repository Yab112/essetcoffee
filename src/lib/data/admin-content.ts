import "server-only";
import { Brackets } from "typeorm";
import { requireStaff } from "@/lib/access/staff";
import { coffeeRepo, feedbackRepo, inquiryRepo, originRepo, postRepo, settingRepo, teamRepo } from "@/lib/db";
import { INQUIRY_KINDS, INQUIRY_STATUSES, type InquiryKind, type InquiryStatus } from "@/lib/db/content-entities";

// Admin reads. Always fresh (no cache) and always behind requireAdmin().

const plain = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s: string) => UUID.test(s);

export async function adminListCoffees() {
  await requireStaff("content.view");
  // Join only the region's id and name, not its long story and profile texts.
  return plain(
    await (await coffeeRepo())
      .createQueryBuilder("c")
      .leftJoin("c.origin", "o")
      .addSelect(["o.id", "o.name"])
      .orderBy("c.sortOrder", "ASC")
      .addOrderBy("c.createdAt", "DESC")
      .getMany(),
  );
}
export async function adminGetCoffee(id: string) {
  await requireStaff("content.view");
  if (!isUuid(id)) return null;
  const row = await (await coffeeRepo()).findOneBy({ id });
  return row ? plain(row) : null;
}

export async function adminListOrigins() {
  await requireStaff("content.view");
  const [rows, counts] = await Promise.all([
    (await originRepo()).find({ order: { sortOrder: "ASC" } }),
    (await coffeeRepo())
      .createQueryBuilder("c")
      .select("c.originId", "originId")
      .addSelect("COUNT(*)::int", "n")
      .groupBy("c.originId")
      .getRawMany<{ originId: string | null; n: number }>(),
  ]);
  const byId = new Map(counts.map((c) => [c.originId, c.n]));
  return plain(rows).map((o) => ({ ...o, coffeeCount: byId.get(o.id) ?? 0 }));
}
export async function adminGetOrigin(id: string) {
  await requireStaff("content.view");
  if (!isUuid(id)) return null;
  const row = await (await originRepo()).findOneBy({ id });
  return row ? plain(row) : null;
}

export async function adminListPosts() {
  await requireStaff("content.view");
  return plain(await (await postRepo()).find({ order: { eventDate: "DESC", createdAt: "DESC" } }));
}
export async function adminGetPost(id: string) {
  await requireStaff("content.view");
  if (!isUuid(id)) return null;
  const row = await (await postRepo()).findOneBy({ id });
  return row ? plain(row) : null;
}

export async function adminListTeam() {
  await requireStaff("content.view");
  return plain(await (await teamRepo()).find({ order: { sortOrder: "ASC", createdAt: "ASC" } }));
}
export async function adminGetTeamMember(id: string) {
  await requireStaff("content.view");
  if (!isUuid(id)) return null;
  const row = await (await teamRepo()).findOneBy({ id });
  return row ? plain(row) : null;
}

export async function adminGetSettings() {
  await requireStaff("settings.view");
  const rows = await (await settingRepo()).find();
  return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Record<string, unknown>;
}

// ---------- Inquiries ----------

export const INQUIRY_PAGE_SIZE = 25;

export type InquiryFilters = { q?: string; status?: InquiryStatus | "open" | "all"; kind?: InquiryKind; starred?: boolean; page: number };

export function parseInquiryFilters(params: Record<string, string | string[] | undefined>): InquiryFilters {
  const one = (k: string) => {
    const v = params[k];
    return (Array.isArray(v) ? v[0] : v) || undefined;
  };
  const status = one("status");
  const kind = one("kind");
  return {
    q: one("q")?.slice(0, 100),
    status:
      status === "open" || status === "all" ? status : status && (INQUIRY_STATUSES as readonly string[]).includes(status) ? (status as InquiryStatus) : undefined,
    kind: kind && (INQUIRY_KINDS as readonly string[]).includes(kind) ? (kind as InquiryKind) : undefined,
    starred: one("starred") === "1" || undefined,
    page: Math.max(1, Number(one("page")) || 1),
  };
}

export async function adminListInquiries(f: InquiryFilters) {
  await requireStaff("inquiries.view");
  const qb = (await inquiryRepo()).createQueryBuilder("i");
  if (f.status === "open") qb.andWhere("i.status IN (:...open)", { open: ["new", "contacted", "samples_sent", "negotiating"] });
  else if (f.status === "all") {
    /* everything, archived included */
  } else if (f.status) qb.andWhere("i.status = :status", { status: f.status });
  else qb.andWhere("i.status <> 'archived'");
  if (f.kind) qb.andWhere("i.kind = :kind", { kind: f.kind });
  if (f.starred) qb.andWhere("i.starred = true");
  if (f.q) {
    const term = `%${f.q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
    qb.andWhere(
      new Brackets((w) =>
        w
          .where("i.name ILIKE :term", { term })
          .orWhere("i.company ILIKE :term", { term })
          .orWhere("i.email ILIKE :term", { term })
          .orWhere("i.country ILIKE :term", { term })
          .orWhere("i.message ILIKE :term", { term })
          .orWhere("i.details::text ILIKE :term", { term })
          .orWhere("array_to_string(i.lots, ',') ILIKE :term", { term }),
      ),
    );
  }
  qb.orderBy("i.createdAt", "DESC").skip((f.page - 1) * INQUIRY_PAGE_SIZE).take(INQUIRY_PAGE_SIZE);
  const [rows, total] = await qb.getManyAndCount();
  return { rows: plain(rows), total, pages: Math.max(1, Math.ceil(total / INQUIRY_PAGE_SIZE)) };
}

export async function adminGetInquiry(id: string) {
  await requireStaff("inquiries.view");
  if (!isUuid(id)) return null;
  const row = await (await inquiryRepo()).findOneBy({ id });
  return row ? plain(row) : null;
}

/** Numbers for the admin overview. */
export async function adminOverview() {
  await requireStaff("overview.view");
  const inq = await inquiryRepo();
  const since = (days: number) => new Date(Date.now() - days * 864e5);

  const [byStatus, byKind, byCountry, last30, prev30, recent, coffees, posts, fb] = await Promise.all([
    inq.createQueryBuilder("i").select("i.status", "status").addSelect("COUNT(*)::int", "n").groupBy("i.status").getRawMany<{ status: InquiryStatus; n: number }>(),
    inq
      .createQueryBuilder("i")
      .select("i.kind", "kind")
      .addSelect("COUNT(*)::int", "n")
      .where("i.createdAt >= :d", { d: since(90) })
      .groupBy("i.kind")
      .getRawMany<{ kind: InquiryKind; n: number }>(),
    inq
      .createQueryBuilder("i")
      .select("COALESCE(NULLIF(TRIM(i.country), ''), 'Unknown')", "country")
      .addSelect("COUNT(*)::int", "n")
      .where("i.createdAt >= :d", { d: since(365) })
      .groupBy("1")
      .orderBy("n", "DESC")
      .limit(6)
      .getRawMany<{ country: string; n: number }>(),
    inq.createQueryBuilder("i").where("i.createdAt >= :d", { d: since(30) }).getCount(),
    inq.createQueryBuilder("i").where("i.createdAt >= :a AND i.createdAt < :b", { a: since(60), b: since(30) }).getCount(),
    inq.find({ order: { createdAt: "DESC" }, take: 6 }),
    (await coffeeRepo())
      .createQueryBuilder("c")
      .select("c.status", "status")
      .addSelect("COUNT(*)::int", "n")
      .where("c.published = true")
      .groupBy("c.status")
      .getRawMany<{ status: string; n: number }>(),
    (await postRepo()).count({ where: { published: true } }),
    (await feedbackRepo())
      .createQueryBuilder("f")
      .select("COUNT(*)::int", "n")
      .addSelect("COALESCE(AVG(f.averageScore), 0)::float", "avg")
      .addSelect("COUNT(*) FILTER (WHERE f.status = 'new')::int", "fresh")
      .where("f.createdAt >= :d", { d: since(30) })
      .getRawOne<{ n: number; avg: number; fresh: number }>(),
  ]);

  const statusCount = (s: InquiryStatus) => byStatus.find((r) => r.status === s)?.n ?? 0;
  const lots = coffees.reduce((a, r) => a + r.n, 0);
  return {
    newInquiries: statusCount("new"),
    open: (["new", "contacted", "samples_sent", "negotiating"] as const).reduce((a, s) => a + statusCount(s), 0),
    won: statusCount("won"),
    pipeline: (["new", "contacted", "samples_sent", "negotiating", "won"] as const).map((s) => ({ status: s, n: statusCount(s) })),
    byKind,
    byCountry,
    last30,
    prev30,
    recent: plain(recent),
    lots,
    lotsAvailable: lots - (coffees.find((r) => r.status === "sold_out")?.n ?? 0),
    posts,
    feedback: fb ?? { n: 0, avg: 0, fresh: 0 },
  };
}
