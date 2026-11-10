import { ctx } from "./context";

// A small in-memory cache for settings the API reads on almost every request
// (page text overrides, brand, photos). Entries are tagged; a save calls
// invalidate() with the same tags, which clears them here and tells the
// website to refresh its own cached pages.
//
// Entries also expire after a minute, so a second API instance never serves
// an old value for long.

const TTL_MS = 60_000;
const store = new Map<string, { at: number; tags: string[]; value: Promise<unknown> }>();

export function cached<T>(tags: string[], key: string, fn: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value as Promise<T>;
  const value = fn();
  store.set(key, { at: Date.now(), tags, value });
  value.catch(() => store.delete(key));
  return value;
}

let pending = new Set<string>();
let timer: NodeJS.Timeout | null = null;

/** Content with these tags changed: clear it here and refresh the website's cached pages. */
export function invalidate(...tags: string[]) {
  for (const t of tags) ctx().tags.add(t);
  for (const [k, e] of store) if (e.tags.some((t) => tags.includes(t))) store.delete(k);
  for (const t of tags) pending.add(t);
  // Several saves in one request (or in quick succession) become one call.
  timer ??= setTimeout(flush, 50);
}

async function flush() {
  const tags = [...pending];
  pending = new Set();
  timer = null;
  const url = process.env.WEB_REVALIDATE_URL;
  const secret = process.env.REVALIDATE_SECRET;
  if (!url || !secret || !tags.length) return;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", "x-revalidate-secret": secret },
        body: JSON.stringify({ tags }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) return;
      console.error(`website refresh failed (${res.status}) for ${tags.join(", ")}`);
    } catch (err) {
      console.error(`website refresh failed for ${tags.join(", ")}`, err);
    }
    await new Promise((r) => setTimeout(r, attempt * 500));
  }
}

/** Sends any refresh still waiting (on shutdown). */
export async function flushInvalidations() {
  if (timer) clearTimeout(timer);
  await flush();
}
