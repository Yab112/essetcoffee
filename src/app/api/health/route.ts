import { connection } from "next/server";
import { getDb } from "@/lib/db";

// Health check for Render and the keep-warm pinger. Cheap: one `select 1`
// with a short timeout. 200 when the database answers, 503 when it doesn't,
// so a broken deploy (wrong DATABASE_URL) never goes live.

const TIMEOUT_MS = 4000;

export async function GET() {
  await connection();
  const started = Date.now();
  try {
    const ds = await withTimeout(getDb(), TIMEOUT_MS);
    await withTimeout(ds.query("select 1"), TIMEOUT_MS);
    return json(200, { ok: true, db: "up", ms: Date.now() - started });
  } catch (err) {
    console.error("[health] database check failed", err instanceof Error ? err.message : err);
    return json(503, { ok: false, db: "down", ms: Date.now() - started });
  }
}

export const HEAD = GET;

function json(status: number, body: Record<string, unknown>) {
  return Response.json(
    { ...body, uptime: Math.round(process.uptime()) },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms);
    p.then(
      (v) => (clearTimeout(t), resolve(v)),
      (e) => (clearTimeout(t), reject(e)),
    );
  });
}
