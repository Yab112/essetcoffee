import { EntitySchema } from "typeorm";
import type { RatingKey, WouldRecommend, WouldReturn } from "@/lib/questions";
import type { FeedbackStatus, Sentiment } from "@/lib/validation";

// EntitySchema (instead of decorators) keeps TypeORM working with Next's SWC
// compiler without reflect-metadata or experimentalDecorators.

export interface Category {
  id: string;
  name: string;
  color: string;
  description: string | null;
  createdAt: Date;
  feedbacks?: Feedback[];
}

export type Feedback = Record<RatingKey, number> & {
  id: string;
  wouldReturn: WouldReturn;
  wouldRecommend: WouldRecommend;
  improvements: string | null;
  liked: string | null;
  visitDate: string;
  guestName: string | null;
  contact: string | null;
  locale: "am" | "en";
  averageScore: number;
  sentiment: Sentiment;
  status: FeedbackStatus;
  starred: boolean;
  adminNote: string | null;
  categoryId: string | null;
  category?: Category | null;
  createdAt: Date;
  updatedAt: Date;
};

const ratingColumn = (name: string) => ({ type: "smallint" as const, name });

export const CategoryEntity = new EntitySchema<Category>({
  name: "Category",
  tableName: "categories",
  columns: {
    id: { type: "uuid", primary: true, generated: "uuid" },
    name: { type: "varchar", length: 60, unique: true },
    color: { type: "varchar", length: 7, default: "#a16207" },
    description: { type: "varchar", length: 200, nullable: true },
    createdAt: { type: "timestamptz", createDate: true, name: "created_at" },
  },
  relations: {
    feedbacks: { type: "one-to-many", target: "Feedback", inverseSide: "category" },
  },
});

export const FeedbackEntity = new EntitySchema<Feedback>({
  name: "Feedback",
  tableName: "feedback",
  columns: {
    id: { type: "uuid", primary: true, generated: "uuid" },
    ratingQuality: ratingColumn("rating_quality"),
    ratingTaste: ratingColumn("rating_taste"),
    ratingSpeed: ratingColumn("rating_speed"),
    ratingStaff: ratingColumn("rating_staff"),
    ratingCleanliness: ratingColumn("rating_cleanliness"),
    ratingValue: ratingColumn("rating_value"),
    ratingMenu: ratingColumn("rating_menu"),
    ratingAccuracy: ratingColumn("rating_accuracy"),
    ratingComfort: ratingColumn("rating_comfort"),
    ratingOverall: ratingColumn("rating_overall"),
    wouldReturn: { type: "varchar", length: 12, name: "would_return" },
    wouldRecommend: { type: "varchar", length: 12, name: "would_recommend" },
    improvements: { type: "text", nullable: true },
    liked: { type: "text", nullable: true },
    visitDate: { type: "date", name: "visit_date" },
    guestName: { type: "varchar", length: 120, nullable: true, name: "guest_name" },
    contact: { type: "varchar", length: 160, nullable: true },
    locale: { type: "varchar", length: 2, default: "am" },
    averageScore: { type: "real", name: "average_score" },
    sentiment: { type: "varchar", length: 10 },
    status: { type: "varchar", length: 12, default: "new" },
    starred: { type: "boolean", default: false },
    adminNote: { type: "text", nullable: true, name: "admin_note" },
    categoryId: { type: "uuid", nullable: true, name: "category_id" },
    createdAt: { type: "timestamptz", createDate: true, name: "created_at" },
    updatedAt: { type: "timestamptz", updateDate: true, name: "updated_at" },
  },
  relations: {
    category: {
      type: "many-to-one",
      target: "Category",
      inverseSide: "feedbacks",
      joinColumn: { name: "category_id" },
      onDelete: "SET NULL",
      nullable: true,
    },
  },
  indices: [
    { name: "idx_feedback_created", columns: ["createdAt"] },
    { name: "idx_feedback_status", columns: ["status"] },
    { name: "idx_feedback_category", columns: ["categoryId"] },
  ],
});
