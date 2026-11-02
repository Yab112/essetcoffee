import { connection, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { readClickToken } from "@/lib/email/tokens";

// Click redirect. The token is signed over the send row AND the destination,
// so this can only ever redirect to a link that was in the email. Stores
// the first click time only (no IP, no device). A click also counts as an open.

export async function GET(request: NextRequest) {
  await connection();
  const c = readClickToken(request.nextUrl.searchParams.get("t"));
  if (!c) return new Response("Invalid link", { status: 400 });
  try {
    await (await getDb()).query(
      `UPDATE email_campaign_sends SET clicked_at = COALESCE(clicked_at, now()), opened_at = COALESCE(opened_at, now()) WHERE id = $1`,
      [c.sendId],
    );
  } catch (e) {
    console.error("[email] click tracking failed", e);
  }
  return Response.redirect(c.url, 302);
}
