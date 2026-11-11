import { Brackets, type Repository, type SelectQueryBuilder } from "typeorm";
import { requireStaff } from "@api/lib/access/staff";
import { categoryRepo, feedbackRepo, getDb, type Feedback } from "@api/lib/db";
import { RATING_QUESTIONS, type RatingKey } from "@eset/core/questions";
import { feedbackQuery, hasFeedbackFilters, PAGE_SIZE, parseFilters, parsePerPage, type FeedbackFilters } from "@eset/core/filters";
export { PAGE_SIZE, parseFilters, type FeedbackFilters };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Date filters are whole days in the café's time zone. */
const CAFE_TZ = "Africa/Addis_Ababa";

/** The status tab: one status, or everything but archived. */
function byStatus(qb: SelectQueryBuilder<Feedback>, status: FeedbackFilters["status"]) {
  if (status) qb.andWhere("f.status = :status", { status });
  else qb.andWhere("f.status <> 'archived'");
  return qb;
}

/** Filters as the address bar would give them: drops anything malformed. */
const clean = (f: Partial<FeedbackFilters>): FeedbackFilters => parseFilters(Object.fromEntries(new URLSearchParams(feedbackQuery(f, { page: true }))));

/** Responses matching the filters, with category and place, in the chosen order. */
function filtered(repo: Repository<Feedback>, raw: Partial<FeedbackFilters>) {
  const filters = clean(raw);
  const qb = repo
    .createQueryBuilder("f")
    .leftJoinAndSelect("f.category", "c")
    .leftJoinAndSelect("f.branch", "b")
    .leftJoinAndSelect("f.area", "a")
    .leftJoinAndSelect("f.table", "t");

  byStatus(qb, filters.status);
  if (filters.sentiment) qb.andWhere("f.sentiment = :sentiment", { sentiment: filters.sentiment });
  if (filters.starred) qb.andWhere("f.starred = true");
  if (filters.category === "none") qb.andWhere("f.categoryId IS NULL");
  else if (filters.category && UUID.test(filters.category))
    qb.andWhere("f.categoryId = :cat", { cat: filters.category });
  // "none": answered without a table code (not: from a branch deleted since)
  if (filters.branch === "none") qb.andWhere("f.branchId IS NULL AND f.branchName IS NULL");
  else if (filters.branch && UUID.test(filters.branch)) qb.andWhere("f.branchId = :branch", { branch: filters.branch });
  if (filters.area && UUID.test(filters.area)) qb.andWhere("f.areaId = :area", { area: filters.area });
  if (filters.table && UUID.test(filters.table)) qb.andWhere("f.tableId = :table", { table: filters.table });
  if (filters.visit === "none") qb.andWhere("f.visitType IS NULL");
  else if (filters.visit) qb.andWhere("f.visitType = :visit", { visit: filters.visit });
  // The average score rounded to a whole number (2.5 counts as 3).
  if (filters.smin) qb.andWhere("ROUND(CAST(f.averageScore AS numeric)) >= :smin", { smin: filters.smin });
  if (filters.smax) qb.andWhere("ROUND(CAST(f.averageScore AS numeric)) <= :smax", { smax: filters.smax });
  if (filters.from) qb.andWhere(`f.createdAt >= (CAST(:fromDay AS timestamp) AT TIME ZONE '${CAFE_TZ}')`, { fromDay: filters.from });
  if (filters.to) qb.andWhere(`f.createdAt < ((CAST(:toDay AS timestamp) + interval '1 day') AT TIME ZONE '${CAFE_TZ}')`, { toDay: filters.to });
  if (filters.q) {
    const term = `%${filters.q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
    qb.andWhere(
      new Brackets((w) =>
        w
          .where("f.improvements ILIKE :term", { term })
          .orWhere("f.liked ILIKE :term", { term })
          .orWhere("f.guestName ILIKE :term", { term })
          .orWhere("f.contact ILIKE :term", { term })
          .orWhere("f.branchName ILIKE :term", { term })
          .orWhere("f.areaName ILIKE :term", { term })
          .orWhere("f.tableLabel ILIKE :term", { term })
          .orWhere("f.adminNote ILIKE :term", { term }),
      ),
    );
  }

  const order = {
    newest: ["f.createdAt", "DESC"],
    oldest: ["f.createdAt", "ASC"],
    lowest: ["f.averageScore", "ASC"],
    highest: ["f.averageScore", "DESC"],
  } as const;
  const [field, dir] = order[filters.sort ?? "newest"];
  return qb.orderBy(field, dir).addOrderBy("f.createdAt", "DESC");
}

export async function listFeedback(raw: FeedbackFilters) {
  await requireStaff("feedback.view");
  const filters = clean(raw);
  const repo = await feedbackRepo();
  const narrowed = hasFeedbackFilters(filters);

  const [[rows, total], inTab] = await Promise.all([
    filtered(repo, filters)
      .skip((filters.page - 1) * parsePerPage(filters.per, PAGE_SIZE))
      .take(parsePerPage(filters.per, PAGE_SIZE))
      .getManyAndCount(),
    // How many the status tab holds without the other filters ("12 of 340").
    narrowed ? byStatus(repo.createQueryBuilder("f"), filters.status).getCount() : null,
  ]);

  return { rows, total, inTab: inTab ?? total, pages: Math.max(1, Math.ceil(total / parsePerPage(filters.per, PAGE_SIZE))) };
}

export async function getFeedback(id: string) {
  await requireStaff("feedback.view");
  if (!UUID.test(id)) return null;
  const repo = await feedbackRepo();
  return repo.findOne({ where: { id }, relations: { category: true, branch: true, area: true, table: true } });
}

export async function listCategories() {
  await requireStaff("feedback.view");
  const [rows, counts] = await Promise.all([
    (await categoryRepo()).find({ order: { name: "ASC" } }),
    (await getDb()).query(
      `SELECT category_id AS id, COUNT(*)::int AS count FROM feedback WHERE category_id IS NOT NULL GROUP BY category_id`,
    ) as Promise<{ id: string; count: number }[]>,
  ]);
  const byId = new Map(counts.map((c) => [c.id, c.count]));
  return rows.map((c) => ({ ...c, count: byId.get(c.id) ?? 0 }));
}

export type DashboardStats = Awaited<ReturnType<typeof getDashboardStats>>;

export async function getDashboardStats(days = 30) {
  await requireStaff("feedback.view");
  const db = await getDb();

  const avgCols = RATING_QUESTIONS.map(
    (q) => `AVG(${db.getMetadata("Feedback").findColumnWithPropertyName(q.key)!.databaseName})::float AS "${q.key}"`,
  ).join(", ");

  const [totals] = await db.query(`
    SELECT
      COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE status = 'new')::int AS "newCount",
      COUNT(*) FILTER (WHERE created_at >= now() - interval '7 days')::int AS "last7",
      COUNT(*) FILTER (WHERE created_at >= now() - interval '14 days' AND created_at < now() - interval '7 days')::int AS "prev7",
      COALESCE(AVG(average_score), 0)::float AS "avgScore",
      COALESCE(AVG(rating_overall), 0)::float AS "avgOverall",
      COALESCE(AVG((would_return = 'yes')::int), 0)::float AS "returnRate",
      COALESCE(AVG((would_recommend = 'yes')::int), 0)::float AS "recommendRate",
      COUNT(*) FILTER (WHERE sentiment = 'positive')::int AS positive,
      COUNT(*) FILTER (WHERE sentiment = 'neutral')::int AS neutral,
      COUNT(*) FILTER (WHERE sentiment = 'negative')::int AS negative,
      ${avgCols}
    FROM feedback
    WHERE status <> 'archived'
  `);

  const trend: { day: string; count: number; avg: number | null }[] = await db.query(
    `
    SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
           COUNT(f.id)::int AS count,
           AVG(f.average_score)::float AS avg
    FROM generate_series(current_date - ($1::int - 1), current_date, interval '1 day') AS d(day)
    LEFT JOIN feedback f ON f.created_at::date = d.day::date AND f.status <> 'archived'
    GROUP BY d.day ORDER BY d.day
  `,
    [days],
  );

  const byCategory: { name: string; color: string; count: number }[] = await db.query(`
    SELECT COALESCE(c.name, 'Uncategorized') AS name, COALESCE(c.color, '#a8a29e') AS color, COUNT(f.id)::int AS count
    FROM feedback f LEFT JOIN categories c ON c.id = f.category_id
    WHERE f.status <> 'archived'
    GROUP BY c.name, c.color ORDER BY count DESC
  `);

  // Per branch, by the QR code the guest scanned. A deleted branch shows under
  // the name the responses kept; "id" is null then, and for no table code.
  const byBranch: { id: string | null; name: string | null; count: number; avg: number }[] = await db.query(`
    SELECT f.branch_id AS id, COALESCE(b.name, f.branch_name) AS name, COUNT(*)::int AS count, AVG(f.average_score)::float AS avg
    FROM feedback f LEFT JOIN branches b ON b.id = f.branch_id
    WHERE f.status <> 'archived'
    GROUP BY f.branch_id, COALESCE(b.name, f.branch_name) ORDER BY count DESC
  `);

  const recent = await (await feedbackRepo()).find({
    order: { createdAt: "DESC" },
    take: 6,
    relations: { category: true },
  });

  const questions = RATING_QUESTIONS.map((q) => ({
    key: q.key as RatingKey,
    label: q.en,
    short: q.short,
    avg: (totals[q.key] as number | null) ?? 0,
  }));

  return {
    total: totals.total as number,
    newCount: totals.newCount as number,
    last7: totals.last7 as number,
    prev7: totals.prev7 as number,
    avgScore: totals.avgScore as number,
    avgOverall: totals.avgOverall as number,
    returnRate: totals.returnRate as number,
    recommendRate: totals.recommendRate as number,
    sentiment: {
      positive: totals.positive as number,
      neutral: totals.neutral as number,
      negative: totals.negative as number,
    },
    questions,
    trend,
    byCategory,
    byBranch,
    recent,
  };
}

/** Every response matching the filters (no paging), for the CSV download. */
export async function exportFeedback(filters: Omit<FeedbackFilters, "page"> = {}): Promise<Feedback[]> {
  await requireStaff("feedback.manage");
  return filtered(await feedbackRepo(), filters).getMany();
}
