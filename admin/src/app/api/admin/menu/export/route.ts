import { AccessError } from "@eset/core/access/staff";
import { menuCsv } from "@/lib/admin-pages";

// The café menu as a spreadsheet. The API builds the file and checks the permission.
export async function GET() {
  try {
    const f = await menuCsv();
    return new Response(f.body, {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${f.filename}"`, "Cache-Control": "no-store" },
    });
  } catch (err) {
    if (err instanceof AccessError) return new Response(err.message, { status: 403 });
    throw err;
  }
}
