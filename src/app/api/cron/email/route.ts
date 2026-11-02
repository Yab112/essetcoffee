import { timingSafeEqual } from "node:crypto";
import { connection, type NextRequest } from "next/server";
import { processQueue } from "@/lib/email/queue";

// Runs the campaign queue: sends scheduled campaigns whose time has come and
// resumes any send that a restart interrupted. Protected by CRON_SECRET:
//   curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://…/api/cron/email
// Called every 10 minutes by .github/workflows/keep-warm.yml (or cron-job.org).

export const maxDuration = 300;

function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? request.nextUrl.searchParams.get("secret") ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function handle(request: NextRequest) {
  await connection();
  if (!authorized(request)) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  const run = await processQueue(4 * 60 * 1000);
  return Response.json({ ok: !run.error, ...run }, { status: run.error ? 500 : 200, headers: { "Cache-Control": "no-store" } });
}

export const POST = handle;
export const GET = handle;
