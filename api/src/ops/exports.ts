import { audit, requireStaff } from "@api/lib/access/staff";
import { exportFeedback } from "@api/lib/data/feedback";
import { exportSubscribers } from "@api/lib/data/email";
import { getMenu, listMenuOrigins, listOptionGroups } from "@api/lib/data/menu";
import { csvCell } from "@eset/core/email/csv";
import type { FeedbackFilters, SubscriberFilters } from "@eset/core/filters";
import { labelFor, RATING_QUESTIONS, VISIT_OPTIONS } from "@eset/core/questions";
import { STATUS_LABELS } from "@eset/core/validation";

// Spreadsheet downloads. The admin streams the file to the browser.

export type CsvFile = { filename: string; body: string };

// BOM so Excel opens Amharic text as UTF-8.
const BOM = "﻿";
const today = () => new Date().toISOString().slice(0, 10);

/** Guest feedback with the filters on the Responses page. Needs "Manage guest feedback" and is written to the audit log. */
export async function feedbackCsv(filters: Omit<FeedbackFilters, "page"> = {}): Promise<CsvFile> {
  const staff = await requireStaff("feedback.manage");
  const rows = await exportFeedback(filters);
  await audit(staff, "feedback.exported", null, { count: rows.length, filters });
  const header = [
    "Submitted",
    "Visit date",
    "Branch",
    "Room",
    "Table",
    "Visit type",
    ...RATING_QUESTIONS.map((q) => q.en),
    "Average",
    "Sentiment",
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
      f.branch?.name ?? f.branchName,
      f.area?.name ?? f.areaName,
      f.table?.label ?? f.tableLabel,
      f.visitType ? labelFor(VISIT_OPTIONS, f.visitType) : "",
      ...RATING_QUESTIONS.map((q) => f[q.key]),
      f.averageScore,
      f.sentiment,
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

/** The whole café menu, staff-only fields included (code, cost price). Needs "See the café menu"; written to the audit log. */
/** The menu as a spreadsheet, with cost prices and codes, so it needs "Manage the café menu". */
export async function menuCsv(): Promise<CsvFile> {
  const staff = await requireStaff("menu.manage");
  const [menu, groups, origins] = await Promise.all([getMenu(), listOptionGroups(), listMenuOrigins()]);
  const items = menu.flatMap((s) => s.items.map((i) => ({ s, i })));
  await audit(staff, "menu.exported", null, { count: items.length });
  const header = [
    "Section",
    "Item",
    "Item (Amharic)",
    "Code",
    "Price",
    "Sizes",
    "Offer price",
    "Offer from",
    "Offer to",
    "Cost price",
    "Available",
    "On menu",
    "Featured",
    "Labels",
    "Allergens",
    "Spice level",
    "Calories",
    "Caffeine",
    "Origin",
    "Roast",
    "Temperature",
    "Prep minutes",
    "Option groups",
    "Season from",
    "Season to",
    "Short description",
  ];
  const lines = items.map(({ s, i }) =>
    [
      s.name,
      i.name,
      i.nameAm,
      i.code,
      i.price,
      i.variants.map((v) => `${v.label} = ${v.price}`).join(" | "),
      i.promoPrice,
      i.promoFrom,
      i.promoTo,
      i.costPrice,
      i.available ? "yes" : "sold out",
      i.visible ? "yes" : "hidden",
      i.featured ? "yes" : "",
      i.tags.join(" | "),
      i.allergens.join(" | "),
      i.spiceLevel || "",
      i.calories,
      i.caffeine,
      origins.find((o) => o.id === i.originId)?.name,
      i.roast,
      i.temperature,
      i.prepMinutes,
      i.optionGroupIds
        .map((id) => groups.find((g) => g.id === id)?.name)
        .filter(Boolean)
        .join(" | "),
      i.availableFrom,
      i.availableTo,
      i.description,
    ]
      .map(csvCell)
      .join(","),
  );
  return { filename: `cafe-menu-${today()}.csv`, body: BOM + [header.map(csvCell).join(","), ...lines].join("\r\n") };
}
