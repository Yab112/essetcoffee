import { exportFeedback } from "@/lib/data/feedback";
import { RATING_QUESTIONS } from "@/lib/questions";
import { STATUS_LABELS } from "@/lib/validation";

function csvCell(value: unknown) {
  const s = value == null ? "" : String(value);
  // Prefix formula-like values so spreadsheets don't execute them.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export async function GET() {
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

  // BOM so Excel opens Amharic text as UTF-8.
  const body = "﻿" + [header.map(csvCell).join(","), ...lines].join("\r\n");
  const date = new Date().toISOString().slice(0, 10);

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="guest-feedback-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
