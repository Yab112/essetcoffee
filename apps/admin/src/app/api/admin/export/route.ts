import { AccessError } from "@eset/shared/access/staff";
import { parseFilters } from "@eset/shared/filters";
import { feedbackCsv } from "@/lib/admin-pages";

// Guest feedback as a spreadsheet, with the filters from the Responses page
// (same query string). The API builds the file (and checks the permission).
export async function GET(request: Request) {
  try {
    const { page: _page, ...filters } = parseFilters(Object.fromEntries(new URL(request.url).searchParams));
    void _page;
    const f = await feedbackCsv(filters);
    return csv(f.filename, f.body);
  } catch (err) {
    if (err instanceof AccessError) return new Response(err.message, { status: 403 });
    throw err;
  }
}

function csv(filename: string, body: string) {
  return new Response(body, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "no-store" },
  });
}
