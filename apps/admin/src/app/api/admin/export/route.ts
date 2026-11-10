import { AccessError } from "@eset/shared/access/staff";
import { feedbackCsv } from "@/lib/admin-pages";

// Guest feedback as a spreadsheet. The API builds the file (and checks the permission).
export async function GET() {
  try {
    const f = await feedbackCsv();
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
