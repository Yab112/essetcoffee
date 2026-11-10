import type { RatingKey, VisitType, WouldRecommend, WouldReturn } from "../questions";
import type { Branch, BranchArea, BranchTable } from "./locations";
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
  /** Null for answers from before the question existed. */
  visitType: VisitType | null;
  // Where the guest scanned the QR code. The API sets these from the table
  // code; the names are copied too, so the response keeps them if the
  // branch, room or table is renamed or deleted later.
  branchId: string | null;
  areaId: string | null;
  tableId: string | null;
  branchName: string | null;
  areaName: string | null;
  tableLabel: string | null;
  branch?: Branch | null;
  area?: BranchArea | null;
  table?: BranchTable | null;
  createdAt: Date;
  updatedAt: Date;
};
