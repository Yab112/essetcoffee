import { connection, type NextRequest } from "next/server";
import { AccessError, audit, requireStaff } from "@/lib/access/staff";
import { exportSubscribers, parseSubscriberFilters } from "@/lib/data/email";
import { csvCell } from "@/lib/email/csv";

// CSV export of the mailing list (with the filters on the page). Needs the
// "Export subscribers" permission and is written to the audit log.

export async function GET(request: NextRequest) {
  await connection();
  let staff;
  try {
    staff = await requireStaff("email.export");
  } catch (err) {
    if (err instanceof AccessError) return new Response(err.message, { status: 403 });
    throw err;
  }
  const { page, ...filters } = parseSubscriberFilters(Object.fromEntries(request.nextUrl.searchParams));
  void page;
  const rows = await exportSubscribers(filters);
  await audit(staff, "email.subscribers_exported", null, { count: rows.length, filters });
  const header = ["email", "name", "company", "country", "language", "status", "tags", "source", "consent", "joined", "confirmed", "unsubscribed", "last_sent"];
  const iso = (d: Date | null) => (d ? new Date(d).toISOString() : "");
  const lines = rows.map((s) =>
    [s.email, s.name, s.company, s.country, s.locale, s.status, s.tags.join("|"), s.source, s.consentNote, iso(s.createdAt), iso(s.confirmedAt), iso(s.unsubscribedAt), iso(s.lastSentAt)].map(csvCell).join(","),
  );
  const body = "﻿" + [header.join(","), ...lines].join("\r\n");
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="subscribers-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
