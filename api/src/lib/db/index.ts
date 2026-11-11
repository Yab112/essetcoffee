import pg from "pg";
import { DataSource, type Repository } from "typeorm";
import {
  CoffeeEntity,
  InquiryEntity,
  OriginEntity,
  PostEntity,
  SettingEntity,
  TeamMemberEntity,
  type Coffee,
  type Inquiry,
  type Origin,
  type Post,
  type Setting,
  type TeamMember,
} from "@api/lib/db/content-entities";
import {
  CampaignEntity,
  CampaignSendEntity,
  EmailGroupEntity,
  EmailTemplateEntity,
  SubscriberEntity,
  type Campaign,
  type CampaignSend,
  type EmailGroup,
  type EmailTemplate,
  type Subscriber,
} from "@api/lib/db/email-entities";
import { CategoryEntity, FeedbackEntity, type Category, type Feedback } from "@api/lib/db/entities";
import { MailLogEntity } from "@api/lib/db/mail-entities";
import { BranchAreaEntity, BranchEntity, BranchTableEntity, type Branch, type BranchArea, type BranchTable } from "@api/lib/db/location-entities";
import { MenuItemEntity, MenuOptionGroupEntity, MenuSectionEntity, type MenuItem, type MenuOptionGroup, type MenuSection } from "@api/lib/db/menu-entities";
import {
  ApprovalRequestEntity,
  AuditEntryEntity,
  StaffRoleEntity,
  StaffSessionEntity,
  StaffTokenEntity,
  StaffUserEntity,
  type ApprovalRequest,
  type AuditEntry,
  type StaffRole,
  type StaffSession,
  type StaffToken,
  type StaffUser,
} from "@api/lib/db/staff-entities";

const DEFAULT_CATEGORIES: Pick<Category, "name" | "color" | "description">[] = [
  { name: "Food & Drink", color: "#c2410c", description: "Quality, taste and menu" },
  { name: "Service", color: "#0f766e", description: "Speed, staff and order accuracy" },
  { name: "Cleanliness", color: "#0369a1", description: "Hygiene of the venue" },
  { name: "Pricing", color: "#a16207", description: "Value for money" },
  { name: "Ambience", color: "#7c3aed", description: "Seating, comfort and atmosphere" },
  { name: "Compliment", color: "#15803d", description: "Praise worth sharing with the team" },
];

const intEnv = (name: string, fallback: number) => {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
};

function createDataSource() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");

  return new DataSource({
    type: "postgres",
    // Pass the driver explicitly: TypeORM loads "pg" with a dynamic require that
    // serverless file tracing (Vercel) can't see, so it would be missing at runtime.
    driver: pg,
    url,
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
    entities: [
      CategoryEntity,
      FeedbackEntity,
      OriginEntity,
      CoffeeEntity,
      PostEntity,
      TeamMemberEntity,
      InquiryEntity,
      SettingEntity,
      StaffUserEntity,
      StaffSessionEntity,
      StaffTokenEntity,
      StaffRoleEntity,
      ApprovalRequestEntity,
      AuditEntryEntity,
      SubscriberEntity,
      CampaignEntity,
      CampaignSendEntity,
      EmailTemplateEntity,
      EmailGroupEntity,
      MailLogEntity,
      MenuSectionEntity,
      MenuItemEntity,
      MenuOptionGroupEntity,
      BranchEntity,
      BranchAreaEntity,
      BranchTableEntity,
    ],
    // Schema sync runs in init() under an advisory lock instead (see below).
    synchronize: false,
    logging: false,
    // One long-running Node server (Render), not serverless: keep a small,
    // steady pool. Supabase's session pooler (port 5432) gives each client a
    // real connection, so stay well under the project's pool size.
    poolSize: intEnv("DB_POOL_MAX", 5),
    connectTimeoutMS: intEnv("DB_CONNECT_TIMEOUT_MS", 10_000),
    applicationName: "eset-web",
    extra: {
      // Close idle connections before the pooler / NAT drops them silently.
      idleTimeoutMillis: intEnv("DB_IDLE_TIMEOUT_MS", 30_000),
      keepAlive: true,
      keepAliveInitialDelayMillis: 10_000,
      // A stuck query should fail, not hold a connection forever.
      statement_timeout: intEnv("DB_STATEMENT_TIMEOUT_MS", 30_000),
      query_timeout: intEnv("DB_STATEMENT_TIMEOUT_MS", 30_000) + 5_000,
    },
  });
}

// Cache the initialized connection across hot reloads and requests.
const globalForDb = globalThis as unknown as { __db?: Promise<DataSource> };

/**
 * Creates missing tables and columns from the entities (unless DB_SYNCHRONIZE
 * is "false"). One run at a time across processes, under an advisory lock:
 * several starting processes would otherwise race to create the same tables
 * ("duplicate key … pg_type_typname_nsp_index").
 */
async function syncSchema(ds: DataSource): Promise<boolean> {
  if (process.env.DB_SYNCHRONIZE === "false") return false;
  const runner = ds.createQueryRunner();
  try {
    await runner.connect();
    await runner.query("SELECT pg_advisory_lock(714230981)");
    await ds.synchronize();
  } finally {
    await runner.query("SELECT pg_advisory_unlock(714230981)").catch(() => {});
    await runner.release();
  }
  return true;
}

async function init() {
  const ds = createDataSource();
  await ds.initialize();
  await syncSchema(ds);
  const categories = ds.getRepository<Category>("Category");
  if ((await categories.count()) === 0) {
    await categories.insert(DEFAULT_CATEGORIES);
  }
  return ds;
}

let repairing: Promise<boolean> | null = null;

/**
 * Puts back tables or columns that something else removed while the API was
 * running (another app on the same database whose schema sync drops columns
 * it doesn't know). Concurrent callers share one run. Returns false when
 * schema sync is switched off.
 */
export function repairSchema(): Promise<boolean> {
  repairing ??= getDb()
    .then(syncSchema)
    .finally(() => {
      repairing = null;
    });
  return repairing;
}

/** Postgres "undefined column" / "undefined table". */
export function isMissingSchema(err: unknown): boolean {
  const e = err as { code?: string; driverError?: { code?: string } } | null;
  const code = e?.code ?? e?.driverError?.code;
  return code === "42703" || code === "42P01";
}

export function getDb(): Promise<DataSource> {
  if (!globalForDb.__db) {
    globalForDb.__db = init().catch((err) => {
      globalForDb.__db = undefined;
      throw err;
    });
  }
  return globalForDb.__db;
}

// Repositories are looked up by entity name so they survive HMR re-creating
// the EntitySchema objects.
export async function feedbackRepo(): Promise<Repository<Feedback>> {
  return (await getDb()).getRepository<Feedback>("Feedback");
}

export async function categoryRepo(): Promise<Repository<Category>> {
  return (await getDb()).getRepository<Category>("Category");
}

async function repo<T extends object>(name: string): Promise<Repository<T>> {
  return (await getDb()).getRepository<T>(name);
}

export const originRepo = () => repo<Origin>("Origin");
export const coffeeRepo = () => repo<Coffee>("Coffee");
export const postRepo = () => repo<Post>("Post");
export const teamRepo = () => repo<TeamMember>("TeamMember");
export const inquiryRepo = () => repo<Inquiry>("Inquiry");
export const settingRepo = () => repo<Setting>("Setting");

export const staffRepo = () => repo<StaffUser>("StaffUser");
export const sessionRepo = () => repo<StaffSession>("StaffSession");
export const tokenRepo = () => repo<StaffToken>("StaffToken");
export const roleRepo = () => repo<StaffRole>("StaffRole");
export const approvalRepo = () => repo<ApprovalRequest>("ApprovalRequest");
export const auditRepo = () => repo<AuditEntry>("AuditEntry");

export const subscriberRepo = () => repo<Subscriber>("Subscriber");
export const campaignRepo = () => repo<Campaign>("Campaign");
export const campaignSendRepo = () => repo<CampaignSend>("CampaignSend");
export const emailTemplateRepo = () => repo<EmailTemplate>("EmailTemplate");
export const emailGroupRepo = () => repo<EmailGroup>("EmailGroup");

export const menuSectionRepo = () => repo<MenuSection>("MenuSection");
export const menuItemRepo = () => repo<MenuItem>("MenuItem");
export const menuOptionGroupRepo = () => repo<MenuOptionGroup>("MenuOptionGroup");

export const branchRepo = () => repo<Branch>("Branch");
export const areaRepo = () => repo<BranchArea>("BranchArea");
export const tableRepo = () => repo<BranchTable>("BranchTable");

export type { Category, Coffee, Feedback, Inquiry, Origin, Post, Setting, TeamMember };
