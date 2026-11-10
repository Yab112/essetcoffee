import { z } from "zod";
import { RATING_KEYS, VISIT_TYPES, type RatingKey } from "./questions";
import { TABLE_CODE_RE } from "./locations";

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
  // Optional for the API (forms opened before the question existed); the form asks for it.
  visitType: z.enum(VISIT_TYPES).nullish().transform((v) => v ?? null),
  // The code from the table QR (/feedback?t=…). The API looks it up itself;
  // a missing, malformed or unknown code just means "no table".
  tableCode: z
    .string()
    .trim()
    .toLowerCase()
    .regex(TABLE_CODE_RE)
    .nullish()
    .catch(null)
    .transform((v) => v ?? null),
  // Honeypot: real guests never see this field.
  website: z.string().max(0).optional(),
});

export type FeedbackInput = z.input<typeof feedbackSchema>;

export { FEEDBACK_STATUSES, SENTIMENTS, STATUS_LABELS, type FeedbackStatus, type Sentiment } from "./feedback-status";

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(60),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a color"),
  description: optionalText(200),
});
