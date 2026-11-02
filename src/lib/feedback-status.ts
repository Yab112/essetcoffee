// Feedback statuses and labels, kept free of zod so client components can
// import them without pulling the validation library into the browser.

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
