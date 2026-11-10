import { audit, requireStaff } from "@api/lib/access/staff";
import { exportFeedback } from "@api/lib/data/feedback";
import { exportSubscribers } from "@api/lib/data/email";
import { csvCell } from "@eset/shared/email/csv";
import type { SubscriberFilters } from "@eset/shared/filters";
import { RATING_QUESTIONS } from "@eset/shared/questions";
import { STATUS_LABELS } from "@eset/shared/validation";

// Spreadsheet downloads. The admin streams the file to the browser.

export type CsvFile = { filename: string; body: string };

// BOM so Excel opens Amharic text as UTF-8.
const BOM = "﻿";
const today = () => new Date().toISOString().slice(0, 10);

export async function feedbackCsv(): Promise<CsvFile> {
  const rows = await exportFeedback();
  const header = [
    "Submitted",
    "Visit date",
    ...RATING_QUESTIONS.map((q) => q.en),
    "Average",
    "Would return",
    "Would recommend",
    "To improve",
    "Liked most",
    "Name",
    "Contact",
    "Status",
    "Category",
    "Starred",
    "Admin note",
  ];
  const lines = rows.map((f) =>
    [
      f.createdAt.toISOString(),
      f.visitDate,
      ...RATING_QUESTIONS.map((q) => f[q.key]),
      f.averageScore,
      f.wouldReturn,
      f.wouldRecommend,
      f.improvements,
      f.liked,
      f.guestName,
      f.contact,
      STATUS_LABELS[f.status],
      f.category?.name,
      f.starred ? "yes" : "",
      f.adminNote,
    ]
      .map(csvCell)
      .join(","),
  );
  return { filename: `guest-feedback-${today()}.csv`, body: BOM + [header.map(csvCell).join(","), ...lines].join("\r\n") };
}

/** The mailing list with the filters on the page. Needs "Export subscribers" and is written to the audit log. */
export async function subscribersCsv(filters: Omit<SubscriberFilters, "page">): Promise<CsvFile> {
  const staff = await requireStaff("email.export");
  const rows = await exportSubscribers(filters);
  await audit(staff, "email.subscribers_exported", null, { count: rows.length, filters });
  const header = ["email", "name", "company", "country", "language", "status", "tags", "source", "consent", "joined", "confirmed", "unsubscribed", "last_sent"];
  const iso = (d: Date | null) => (d ? new Date(d).toISOString() : "");
  const lines = rows.map((s) =>
    [s.email, s.name, s.company, s.country, s.locale, s.status, s.tags.join("|"), s.source, s.consentNote, iso(s.createdAt), iso(s.confirmedAt), iso(s.unsubscribedAt), iso(s.lastSentAt)].map(csvCell).join(","),
  );
  return { filename: `subscribers-${today()}.csv`, body: BOM + [header.join(","), ...lines].join("\r\n") };
}
