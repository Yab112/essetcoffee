import { flushInvalidations } from "@api/core/cache";
import { getDb } from "@api/lib/db";
import { processQueue } from "@api/lib/email/queue";
import { buildServer } from "./server";

// Starts the API: database first (schema check), then HTTP, then the email
// queue on a timer (it sends scheduled campaigns and resumes interrupted ones).

const port = Number(process.env.PORT ?? 4000);
const host = process.env.HOST ?? "0.0.0.0";
const QUEUE_EVERY_MS = Math.max(30, Number(process.env.EMAIL_QUEUE_INTERVAL_SECONDS ?? 60)) * 1000;

async function main() {
  await getDb();
  const app = await buildServer();
  await app.listen({ port, host });
  app.log.info(`API listening on ${host}:${port}`);

  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const r = await processQueue(4 * 60 * 1000);
      if (r.error) app.log.error(`[email] queue: ${r.error}`);
    } catch (err) {
      app.log.error({ err }, "[email] queue run failed");
    } finally {
      running = false;
    }
  };
  const timer = process.env.EMAIL_QUEUE_INTERVAL_SECONDS === "0" ? null : setInterval(tick, QUEUE_EVERY_MS);

  const stop = async (signal: string) => {
    app.log.info(`${signal}: shutting down`);
    if (timer) clearInterval(timer);
    await app.close();
    await flushInvalidations();
    await (await getDb()).destroy().catch(() => {});
    process.exit(0);
  };
  process.on("SIGTERM", () => void stop("SIGTERM"));
  process.on("SIGINT", () => void stop("SIGINT"));
}

main().catch((err) => {
  console.error("API failed to start", err);
  process.exit(1);
});
