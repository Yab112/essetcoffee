// Inserts sample responses for local demos: `pnpm db:seed-demo [count]`
import { config } from "dotenv";
import { DataSource } from "typeorm";
import { CategoryEntity, FeedbackEntity, type Category, type Feedback } from "@api/lib/db/entities";
import { RATING_KEYS } from "@eset/shared/questions";

config({ path: ".env.local" });
config();

const IMPROVE = [
  "አገልግሎቱ ትንሽ ዘግይቷል፣ እባካችሁ ፍጥነቱን አሻሽሉ።",
  "The coffee was great but we waited 25 minutes for food.",
  "መጸዳጃ ቤቱ ንጹህ መሆን አለበት።",
  "Prices went up a lot recently.",
  "More vegetarian options please — ጾም ምግቦች ይጨመሩ።",
  "Music was too loud in the evening.",
  "",
  "",
];
const LIKED = [
  "ቡናው በጣም ጣፋጭ ነው!",
  "Friendly waiters, especially at the counter.",
  "Lovely view and comfortable seats.",
  "ፈጣን አገልግሎት እና ጥሩ አቀባበል",
  "The macchiato is the best in town.",
  "",
];
const NAMES = ["Abebe", "Hana", "Selam", "Dawit", "Meron", "", "", ""];

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

async function main() {
  const count = Number(process.argv[2]) || 60;
  const ds = new DataSource({
    type: "postgres",
    url: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
    entities: [CategoryEntity, FeedbackEntity],
    synchronize: true,
  });
  await ds.initialize();
  const cats = await ds.getRepository<Category>("Category").find();
  const repo = ds.getRepository<Feedback>("Feedback");

  const rows = Array.from({ length: count }, () => {
    const mood = Math.random();
    const base = mood < 0.15 ? 2 : mood < 0.35 ? 3 : 4;
    const ratings = Object.fromEntries(
      RATING_KEYS.map((k) => [k, Math.min(5, Math.max(1, base + Math.round(Math.random() * 2 - 0.6)))]),
    );
    const avg = RATING_KEYS.reduce((s, k) => s + ratings[k], 0) / RATING_KEYS.length;
    const created = new Date(Date.now() - Math.random() * 30 * 86400000);
    return {
      ...ratings,
      wouldReturn: avg >= 3.5 ? "yes" : avg >= 2.5 ? "undecided" : "no",
      wouldRecommend: avg >= 3.8 ? "yes" : avg >= 2.8 ? "maybe" : "no",
      improvements: pick(IMPROVE) || null,
      liked: avg >= 3 ? pick(LIKED) || null : null,
      visitDate: created.toISOString().slice(0, 10),
      guestName: pick(NAMES) || null,
      contact: null,
      locale: Math.random() < 0.7 ? "am" : "en",
      averageScore: Math.round(avg * 100) / 100,
      sentiment: avg >= 3.75 ? "positive" : avg < 2.75 ? "negative" : "neutral",
      status: pick(["new", "new", "in_review", "resolved"]),
      starred: Math.random() < 0.1,
      categoryId: Math.random() < 0.6 && cats.length ? pick(cats).id : null,
      createdAt: created,
    } as Partial<Feedback>;
  });

  await repo.insert(rows);
  console.log(`Inserted ${rows.length} demo responses.`);
  await ds.destroy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
