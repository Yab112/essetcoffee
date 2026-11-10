import "server-only";
import { headers } from "next/headers";
import { decode, encode, type RpcResponse } from "@eset/shared/codec";

// The website reads everything from the API (apps/api), server to server.
// Reads are cached by Next ("use cache" + cacheTag in lib/data and
// lib/content); the API calls /api/revalidate with the tags that changed
// whenever the admin saves, so pages stay fast and still show edits at once.

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- any function signature
type Fn = (...args: any[]) => unknown;

const apiUrl = () => (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");

async function call(op: string, args: unknown[], client?: { ip: string; ua: string }): Promise<unknown> {
  const res = await fetch(`${apiUrl()}/v1/rpc/${encodeURIComponent(op)}`, {
    method: "POST",
    cache: "no-store",
    headers: {
      "content-type": "application/json",
      "x-internal-key": process.env.INTERNAL_API_KEY ?? "",
      ...(client ? { "x-client-ip": client.ip, "x-client-ua": client.ua } : {}),
    },
    body: JSON.stringify({ args: encode(args) }),
  });
  const body = (await res.json().catch(() => ({}))) as RpcResponse;
  if (body.error) throw new Error(`[api] ${op}: ${body.error.message || res.status}`);
  return decode(body.result ?? null);
}

/** A public read (safe inside "use cache": it sends nothing about the visitor). */
export function read<F extends Fn>(name: string, args: Parameters<F>) {
  return call(name, args) as Promise<Awaited<ReturnType<F>>>;
}

/** A guest form action: passes the visitor's address and browser on, for spam limits. */
export async function act<F extends Fn>(name: string, args: Parameters<F>) {
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "").trim();
  return call(name, args, { ip, ua: h.get("user-agent") ?? "" }) as Promise<Awaited<ReturnType<F>>>;
}
