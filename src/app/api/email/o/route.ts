import { connection, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { readOpenToken } from "@/lib/email/tokens";

// Open pixel. Records only the first time the email was opened (a timestamp
// on the send row): no IP address, no device, no location. Apple Mail and
// some corporate filters pre-load images, so treat opens as a rough signal.

const GIF = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

export async function GET(request: NextRequest) {
  await connection();
  const id = readOpenToken(request.nextUrl.searchParams.get("t"));
  if (id) {
    try {
      await (await getDb()).query(`UPDATE email_campaign_sends SET opened_at = now() WHERE id = $1 AND opened_at IS NULL`, [id]);
    } catch (e) {
      console.error("[email] open tracking failed", e);
    }
  }
  return new Response(new Uint8Array(GIF), {
    headers: { "Content-Type": "image/gif", "Cache-Control": "no-store, max-age=0", "Content-Length": String(GIF.length) },
  });
}
