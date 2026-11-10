import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { ALL_TAGS, type CacheTag } from "@eset/shared/cache-tags";

// Called by the API after an admin save: { "tags": ["coffees", …] }. Marks
// those cached reads stale so the next visit shows the change.

export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET ?? "";
  const given = Buffer.from(request.headers.get("x-revalidate-secret") ?? "");
  if (secret.length < 16 || given.length !== Buffer.byteLength(secret) || !timingSafeEqual(given, Buffer.from(secret)))
    return Response.json({ ok: false }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as { tags?: unknown };
  const tags = (Array.isArray(body.tags) ? body.tags : []).filter((t): t is CacheTag => ALL_TAGS.includes(t as CacheTag));
  for (const t of tags) revalidateTag(t, { expire: 0 });
  return Response.json({ ok: true, tags });
}
