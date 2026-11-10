import type { NextRequest } from "next/server";
import { AccessError } from "@eset/shared/access/staff";
import { parseSubscriberFilters } from "@eset/shared/filters";
import { subscribersCsv } from "@/lib/admin-pages";

// The mailing list as a spreadsheet, with the filters on the page. The API
// checks "Export subscribers" and writes the export to the audit log.
export async function GET(request: NextRequest) {
  const { page, ...filters } = parseSubscriberFilters(Object.fromEntries(request.nextUrl.searchParams));
  void page;
  try {
    const f = await subscribersCsv(filters);
    return new Response(f.body, {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${f.filename}"`, "Cache-Control": "no-store" },
    });
  } catch (err) {
    if (err instanceof AccessError) return new Response(err.message, { status: 403 });
    throw err;
  }
}
