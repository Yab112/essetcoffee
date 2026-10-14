import { z } from "zod";
import { RATING_KEYS, type RatingKey } from "./questions";

const rating = z.coerce.number().int().min(1).max(5);

const ratingsShape = Object.fromEntries(RATING_KEYS.map((k) => [k, rating])) as Record<
  RatingKey,
  typeof rating
>;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

export const feedbackSchema = z.object({
  ...ratingsShape,
  wouldReturn: z.enum(["yes", "undecided", "no"]),
  wouldRecommend: z.enum(["yes", "maybe", "no"]),
  improvements: optionalText(2000),
  liked: optionalText(2000),
  visitDate: z.iso.date(),
  guestName: optionalText(120),
  contact: optionalText(160),
  locale: z.enum(["am", "en"]).default("am"),
  // Honeypot: real guests never see this field.
  website: z.string().max(0).optional(),
});

export type FeedbackInput = z.input<typeof feedbackSchema>;

export const FEEDBACK_STATUSES = ["new", "in_review", "resolved", "archived"] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export const STATUS_LABELS: Record<FeedbackStatus, string> = {
  new: "New",
  in_review: "In review",
  resolved: "Resolved",
  archived: "Archived",
};

export const SENTIMENTS = ["positive", "neutral", "negative"] as const;
export type Sentiment = (typeof SENTIMENTS)[number];

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(60),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a color"),
  description: optionalText(200),
});
