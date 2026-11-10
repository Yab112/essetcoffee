import { EntitySchema } from "typeorm";
import type { Origin, Coffee, Post, TeamMember, Inquiry, Setting } from "@eset/shared/types/content";

export * from "@eset/shared/types/content";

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
