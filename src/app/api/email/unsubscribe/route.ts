import { type NextRequest } from "next/server";
import { unsubscribeById } from "@/lib/email/subscribers";
import { readUnsubscribeToken } from "@/lib/email/tokens";

// RFC 8058 one-click unsubscribe. Mail clients (Gmail, Apple Mail, Yahoo)
// POST here from the List-Unsubscribe header without opening a page. A plain
// GET (someone pasting the URL) goes to the page with the button instead.

export async function POST(request: NextRequest) {
  const token = readUnsubscribeToken(request.nextUrl.searchParams.get("t"));
  if (!token) return new Response("Invalid link", { status: 400 });
  try {
    await unsubscribeById(token.subscriberId);
  } catch (e) {
    console.error("[email] one-click unsubscribe failed", e);
    return new Response("Try again later", { status: 503 });
  }
  return new Response("Unsubscribed", { status: 200, headers: { "Cache-Control": "no-store" } });
}

export function GET(request: NextRequest) {
  const t = request.nextUrl.searchParams.get("t") ?? "";
  const url = new URL(`/en/newsletter/unsubscribe?t=${encodeURIComponent(t)}`, request.nextUrl.origin);
  return Response.redirect(url, 303);
}
