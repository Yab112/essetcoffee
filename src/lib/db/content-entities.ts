import { EntitySchema } from "typeorm";
import type { Localized } from "@/lib/i18n/config";

// Website content. Every customer-facing text field is a `Localized` jsonb
// value ({ en, ar, zh, am }); English is required, the rest fall back to it.

export const COFFEE_PROCESSES = ["washed", "natural", "honey", "anaerobic"] as const;
export type CoffeeProcess = (typeof COFFEE_PROCESSES)[number];

export const COFFEE_STATUSES = ["spot", "afloat", "at_origin", "pre_shipment", "sold_out"] as const;
export type CoffeeStatus = (typeof COFFEE_STATUSES)[number];

export const COFFEE_TIERS = ["specialty", "premium", "commercial"] as const;
export type CoffeeTier = (typeof COFFEE_TIERS)[number];

export interface Origin {
  id: string;
  slug: string;
  name: Localized;
  summary: Localized;
  story: Localized;
  altitudeMin: number | null;
  altitudeMax: number | null;
  /** Month numbers 1–12 when cherries are picked. */
  harvestMonths: number[];
  /** Typical flavour words for the region, English keys. */
  profile: Localized;
  /** Administrative zone and regional state, e.g. "Gedeo Zone, South Ethiopia". */
  zone: Localized;
  /** Main growing districts (woredas), comma separated. */
  keyAreas: string | null;
  varieties: string | null;
  /** Processes the region is known for (CoffeeProcess keys). */
  processes: string[];
  /** Typical export grade range, e.g. "G1–G2". */
  grades: string | null;
  soil: Localized;
  /** Annual rainfall, e.g. "1,200–1,800 mm". */
  rainfall: string | null;
  /** Cup character on a 1–5 scale (typical for the region). */
  acidity: number | null;
  body: number | null;
  sweetness: number | null;
  /** Who buys it and how it is used: roast style, menus, blends. */
  bestFor: Localized;
  /** What Eset does in the region: own farm, partner stations, etc. */
  ourWork: Localized;
  /** Centre of the growing area, for the map. */
  lat: number | null;
  lng: number | null;
  image: string | null;
  published: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
  coffees?: Coffee[];
}

export interface Coffee {
  id: string;
  slug: string;
  /** Short lot code buyers quote back to us, e.g. "ESC-YRG-G1-W24". */
  lotCode: string;
  name: Localized;
  originId: string | null;
  origin?: Origin | null;
  /** Woreda, kebele or washing station. */
  locality: string | null;
  process: CoffeeProcess;
  grade: string;
  tier: CoffeeTier;
  altitudeMin: number | null;
  altitudeMax: number | null;
  varieties: string | null;
  cupScore: number | null;
  /** Cup notes, comma separated, per language. */
  notes: Localized;
  description: Localized;
  cropYear: string | null;
  bagSize: string | null;
  bagsAvailable: number | null;
  status: CoffeeStatus;
  certifications: string[];
  images: string[];
  featured: boolean;
  published: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export const POST_KINDS = ["exhibition", "news", "harvest"] as const;
export type PostKind = (typeof POST_KINDS)[number];

export interface Post {
  id: string;
  slug: string;
  kind: PostKind;
  title: Localized;
  excerpt: Localized;
  body: Localized;
  location: string | null;
  eventDate: string | null;
  cover: string | null;
  gallery: string[];
  published: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface TeamMember {
  id: string;
  name: string;
  role: Localized;
  bio: Localized;
  /** Markets this person looks after, e.g. "Middle East, China". */
  markets: string | null;
  email: string | null;
  phone: string | null;
  photo: string | null;
  published: boolean;
  sortOrder: number;
  createdAt: Date;
}

export const INQUIRY_KINDS = ["sample", "quote", "contact", "meeting"] as const;
export type InquiryKind = (typeof INQUIRY_KINDS)[number];

export const INQUIRY_STATUSES = ["new", "contacted", "samples_sent", "negotiating", "won", "lost", "archived"] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

export interface Inquiry {
  id: string;
  kind: InquiryKind;
  name: string;
  company: string | null;
  email: string;
  phone: string | null;
  country: string | null;
  /** Destination port or city. */
  destination: string | null;
  /** Lot codes the buyer picked. */
  lots: string[];
  volume: string | null;
  message: string | null;
  /** Type-specific answers (address, quantity, call slots…), one shape per kind: see lib/inquiry/details. Null on old rows. */
  details: Record<string, unknown> | null;
  /** Price offers: "FOB", "CIF", "CFR" or "FCA". */
  incoterm: string | null;
  /** Price offers: the quantity as the buyer gave it, e.g. "2 × container". */
  quantity: string | null;
  locale: string;
  status: InquiryStatus;
  starred: boolean;
  adminNote: string | null;
  /** The automatic "we received your request" email to the buyer. */
  replyStatus: "sent" | "logged" | "failed" | null;
  replySentAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Key/value settings edited from the admin (contact details, numbers, links). */
export interface Setting {
  key: string;
  value: unknown;
  updatedAt: Date;
}

const ts = {
  createdAt: { type: "timestamptz" as const, createDate: true, name: "created_at" },
  updatedAt: { type: "timestamptz" as const, updateDate: true, name: "updated_at" },
};
const localized = (nullable = false) => ({ type: "jsonb" as const, default: () => "'{}'", nullable });
const uuidPk = { type: "uuid" as const, primary: true, generated: "uuid" as const };

export const OriginEntity = new EntitySchema<Origin>({
  name: "Origin",
  tableName: "origins",
  columns: {
    id: uuidPk,
    slug: { type: "varchar", length: 80, unique: true },
    name: localized(),
    summary: localized(),
    story: localized(),
    altitudeMin: { type: "int", nullable: true, name: "altitude_min" },
    altitudeMax: { type: "int", nullable: true, name: "altitude_max" },
    harvestMonths: { type: "int", array: true, default: () => "'{}'", name: "harvest_months" },
    profile: localized(),
    zone: localized(),
    keyAreas: { type: "varchar", length: 240, nullable: true, name: "key_areas" },
    varieties: { type: "varchar", length: 240, nullable: true },
    processes: { type: "varchar", array: true, default: () => "'{}'" },
    grades: { type: "varchar", length: 40, nullable: true },
    soil: localized(),
    rainfall: { type: "varchar", length: 40, nullable: true },
    acidity: { type: "smallint", nullable: true },
    body: { type: "smallint", nullable: true },
    sweetness: { type: "smallint", nullable: true },
    bestFor: { ...localized(), name: "best_for" },
    ourWork: { ...localized(), name: "our_work" },
    lat: { type: "real", nullable: true },
    lng: { type: "real", nullable: true },
    image: { type: "text", nullable: true },
    published: { type: "boolean", default: true },
    sortOrder: { type: "int", default: 0, name: "sort_order" },
    ...ts,
  },
  relations: {
    coffees: { type: "one-to-many", target: "Coffee", inverseSide: "origin" },
  },
  indices: [{ name: "idx_origins_published", columns: ["published", "sortOrder"] }],
});

export const CoffeeEntity = new EntitySchema<Coffee>({
  name: "Coffee",
  tableName: "coffees",
  columns: {
    id: uuidPk,
    slug: { type: "varchar", length: 100, unique: true },
    lotCode: { type: "varchar", length: 40, name: "lot_code" },
    name: localized(),
    originId: { type: "uuid", nullable: true, name: "origin_id" },
    locality: { type: "varchar", length: 160, nullable: true },
    process: { type: "varchar", length: 16 },
    grade: { type: "varchar", length: 16 },
    tier: { type: "varchar", length: 16, default: "specialty" },
    altitudeMin: { type: "int", nullable: true, name: "altitude_min" },
    altitudeMax: { type: "int", nullable: true, name: "altitude_max" },
    varieties: { type: "varchar", length: 160, nullable: true },
    cupScore: { type: "real", nullable: true, name: "cup_score" },
    notes: localized(),
    description: localized(),
    cropYear: { type: "varchar", length: 16, nullable: true, name: "crop_year" },
    bagSize: { type: "varchar", length: 40, nullable: true, name: "bag_size" },
    bagsAvailable: { type: "int", nullable: true, name: "bags_available" },
    status: { type: "varchar", length: 16, default: "at_origin" },
    certifications: { type: "text", array: true, default: () => "'{}'" },
    images: { type: "text", array: true, default: () => "'{}'" },
    featured: { type: "boolean", default: false },
    published: { type: "boolean", default: true },
    sortOrder: { type: "int", default: 0, name: "sort_order" },
    ...ts,
  },
  relations: {
    origin: {
      type: "many-to-one",
      target: "Origin",
      inverseSide: "coffees",
      joinColumn: { name: "origin_id" },
      onDelete: "SET NULL",
      nullable: true,
    },
  },
  indices: [
    { name: "idx_coffees_published", columns: ["published", "sortOrder"] },
    // Join to the region and the per-region counts in the admin.
    { name: "idx_coffees_origin", columns: ["originId"] },
  ],
});

export const PostEntity = new EntitySchema<Post>({
  name: "Post",
  tableName: "posts",
  columns: {
    id: uuidPk,
    slug: { type: "varchar", length: 120, unique: true },
    kind: { type: "varchar", length: 16, default: "news" },
    title: localized(),
    excerpt: localized(),
    body: localized(),
    location: { type: "varchar", length: 120, nullable: true },
    eventDate: { type: "date", nullable: true, name: "event_date" },
    cover: { type: "text", nullable: true },
    gallery: { type: "text", array: true, default: () => "'{}'" },
    published: { type: "boolean", default: true },
    ...ts,
  },
  indices: [
    { name: "idx_posts_date", columns: ["eventDate"] },
    { name: "idx_posts_published_date", columns: ["published", "eventDate"] },
  ],
});

export const TeamMemberEntity = new EntitySchema<TeamMember>({
  name: "TeamMember",
  tableName: "team_members",
  columns: {
    id: uuidPk,
    name: { type: "varchar", length: 120 },
    role: localized(),
    bio: localized(),
    markets: { type: "varchar", length: 160, nullable: true },
    email: { type: "varchar", length: 160, nullable: true },
    phone: { type: "varchar", length: 40, nullable: true },
    photo: { type: "text", nullable: true },
    published: { type: "boolean", default: true },
    sortOrder: { type: "int", default: 0, name: "sort_order" },
    createdAt: ts.createdAt,
  },
  indices: [{ name: "idx_team_published", columns: ["published", "sortOrder"] }],
});

export const InquiryEntity = new EntitySchema<Inquiry>({
  name: "Inquiry",
  tableName: "inquiries",
  columns: {
    id: uuidPk,
    kind: { type: "varchar", length: 12 },
    name: { type: "varchar", length: 120 },
    company: { type: "varchar", length: 160, nullable: true },
    email: { type: "varchar", length: 160 },
    phone: { type: "varchar", length: 40, nullable: true },
    country: { type: "varchar", length: 80, nullable: true },
    destination: { type: "varchar", length: 120, nullable: true },
    lots: { type: "text", array: true, default: () => "'{}'" },
    volume: { type: "varchar", length: 80, nullable: true },
    message: { type: "text", nullable: true },
    details: { type: "jsonb", nullable: true },
    incoterm: { type: "varchar", length: 8, nullable: true },
    quantity: { type: "varchar", length: 60, nullable: true },
    locale: { type: "varchar", length: 2, default: "en" },
    status: { type: "varchar", length: 16, default: "new" },
    starred: { type: "boolean", default: false },
    adminNote: { type: "text", nullable: true, name: "admin_note" },
    replyStatus: { type: "varchar", length: 8, nullable: true, name: "reply_status" },
    replySentAt: { type: "timestamptz", nullable: true, name: "reply_sent_at" },
    ...ts,
  },
  indices: [
    { name: "idx_inquiries_created", columns: ["createdAt"] },
    { name: "idx_inquiries_status", columns: ["status"] },
  ],
});

export const SettingEntity = new EntitySchema<Setting>({
  name: "Setting",
  tableName: "settings",
  columns: {
    key: { type: "varchar", length: 60, primary: true },
    value: { type: "jsonb" },
    updatedAt: ts.updatedAt,
  },
});
