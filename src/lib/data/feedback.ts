import "server-only";
import { Brackets } from "typeorm";
import { requireStaff } from "@/lib/access/staff";
import { categoryRepo, feedbackRepo, getDb, type Feedback } from "@/lib/db";
import { RATING_QUESTIONS, type RatingKey } from "@/lib/questions";
import { FEEDBACK_STATUSES, SENTIMENTS, type FeedbackStatus, type Sentiment } from "@/lib/validation";

export const PAGE_SIZE = 20;

export type FeedbackFilters = {
  q?: string;
  status?: FeedbackStatus;
  category?: string; // category id or "none"
  sentiment?: Sentiment;
  starred?: boolean;
  sort?: "newest" | "oldest" | "lowest" | "highest";
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;

export function parseFilters(params: RawParams): FeedbackFilters {
  const one = (k: string) => {
    const v = params[k];
    return (Array.isArray(v) ? v[0] : v) || undefined;
  };
  const status = one("status") as FeedbackStatus | undefined;
  const sentiment = one("sentiment") as Sentiment | undefined;
  const sort = one("sort") as FeedbackFilters["sort"];
  return {
    q: one("q")?.slice(0, 100),
    status: status && FEEDBACK_STATUSES.includes(status) ? status : undefined,
    category: one("category"),
    sentiment: sentiment && SENTIMENTS.includes(sentiment) ? sentiment : undefined,
    starred: one("starred") === "1" || undefined,
    sort: sort && ["newest", "oldest", "lowest", "highest"].includes(sort) ? sort : "newest",
    page: Math.max(1, Number(one("page")) || 1),
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function listFeedback(filters: FeedbackFilters) {
  await requireStaff("feedback.view");
  const repo = await feedbackRepo();
  const qb = repo.createQueryBuilder("f").leftJoinAndSelect("f.category", "c");

  if (filters.status) qb.andWhere("f.status = :status", { status: filters.status });
  else qb.andWhere("f.status <> 'archived'");
  if (filters.sentiment) qb.andWhere("f.sentiment = :sentiment", { sentiment: filters.sentiment });
  if (filters.starred) qb.andWhere("f.starred = true");
  if (filters.category === "none") qb.andWhere("f.categoryId IS NULL");
  else if (filters.category && UUID.test(filters.category))
    qb.andWhere("f.categoryId = :cat", { cat: filters.category });
  if (filters.q) {
    const term = `%${filters.q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
    qb.andWhere(
      new Brackets((w) =>
        w
          .where("f.improvements ILIKE :term", { term })
          .orWhere("f.liked ILIKE :term", { term })
          .orWhere("f.guestName ILIKE :term", { term })
          .orWhere("f.contact ILIKE :term", { term })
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
  qb.orderBy(field, dir).addOrderBy("f.createdAt", "DESC");

  const [rows, total] = await qb
    .skip((filters.page - 1) * PAGE_SIZE)
    .take(PAGE_SIZE)
    .getManyAndCount();

  return { rows, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getFeedback(id: string) {
  await requireStaff("feedback.view");
  if (!UUID.test(id)) return null;
  const repo = await feedbackRepo();
  return repo.findOne({ where: { id }, relations: { category: true } });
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
    recent,
  };
}

export async function exportFeedback(): Promise<Feedback[]> {
  await requireStaff("feedback.manage");
  return (await feedbackRepo()).find({ order: { createdAt: "DESC" }, relations: { category: true } });
}
