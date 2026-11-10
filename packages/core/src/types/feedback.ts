import type { RatingKey, WouldRecommend, WouldReturn } from "../questions";
import type { FeedbackStatus, Sentiment } from "../validation";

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
