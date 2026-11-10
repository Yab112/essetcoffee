import { AsyncLocalStorage } from "node:async_hooks";

// What one API request knows about its caller: the staff session token (sent
// by the admin as a Bearer token), the end user's address and browser (sent
// by the website/admin server, trusted because the call carries the internal
// key), and what the response must tell the caller to do with its cookie.

export type RequestCtx = {
  token: string | null;
  ip: string | null;
  userAgent: string | null;
  /** The admin's own address (for invite and reset links) when ADMIN_BASE_URL isn't set. */
  origin: string | null;
  memo: Map<string, Promise<unknown>>;
  session: { set?: string; clear?: boolean };
  /** The admin should re-render the page it's on (the action changed what it shows). */
  refresh: boolean;
  /** Cache tags this call changed (the admin refreshes its own cached copies). */
  tags: Set<string>;
};

const als = new AsyncLocalStorage<RequestCtx>();

export const newCtx = (c: Partial<RequestCtx> = {}): RequestCtx => ({
  token: null,
  ip: null,
  userAgent: null,
  origin: null,
  memo: new Map(),
  session: {},
  refresh: false,
  tags: new Set(),
  ...c,
});

export const runWithCtx = <T>(c: RequestCtx, fn: () => Promise<T>) => als.run(c, fn);

/** The current request, or an empty context for background jobs (the email queue). */
export function ctx(): RequestCtx {
  return als.getStore() ?? newCtx();
}

/** Once per request: the same lookup made twice in one call hits the database once. */
export function memo<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const m = ctx().memo;
  if (!m.has(key)) m.set(key, fn());
  return m.get(key) as Promise<T>;
}

/** Work that shouldn't hold up the answer (alerts, confirmation emails). */
export function after(fn: () => unknown) {
  setImmediate(() => {
    Promise.resolve()
      .then(fn)
      .catch((err) => console.error("background task failed", err));
  });
}

/** Asks the admin to re-render the current page once this call returns. */
export function refresh() {
  ctx().refresh = true;
}
