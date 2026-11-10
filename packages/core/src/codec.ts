// JSON that keeps Dates, Maps, Sets, FormData and undefined intact, for calls
// between the website/admin and the API. Both sides use the same codec, so a
// function returns the same values over HTTP as it did in-process.

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

const TAG = "$t";

export function encode(v: unknown): Json {
  if (v === undefined) return { [TAG]: "u" };
  if (v === null || typeof v === "boolean" || typeof v === "string") return v;
  if (typeof v === "number") return Number.isFinite(v) ? v : { [TAG]: "n", v: String(v) };
  if (typeof v === "bigint") return { [TAG]: "b", v: v.toString() };
  if (v instanceof Date) return { [TAG]: "d", v: Number.isNaN(v.getTime()) ? null : v.toISOString() };
  if (Array.isArray(v)) return v.map(encode);
  if (v instanceof Map) return { [TAG]: "m", v: [...v].map(([k, x]) => [encode(k), encode(x)]) };
  if (v instanceof Set) return { [TAG]: "s", v: [...v].map(encode) };
  if (typeof FormData !== "undefined" && v instanceof FormData) {
    const entries: Json[] = [];
    for (const [k, x] of v.entries()) {
      if (typeof x !== "string") throw new Error(`Files can't be sent to the API (field "${k}"). Upload them to Cloudinary first.`);
      entries.push([k, x]);
    }
    return { [TAG]: "f", v: entries };
  }
  if (typeof v === "object") {
    const out: Record<string, Json> = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) if (typeof x !== "function") out[k] = encode(x);
    if (TAG in out) return { [TAG]: "o", v: out };
    return out;
  }
  return null;
}

export function decode<T = unknown>(v: Json): T {
  return walk(v) as T;
}

function walk(v: Json): unknown {
  if (v === null || typeof v !== "object") return v;
  if (Array.isArray(v)) return v.map(walk);
  if (TAG in v) {
    const t = v[TAG];
    const x = v.v as Json;
    switch (t) {
      case "u": return undefined;
      case "n": return Number(x);
      case "b": return BigInt(x as string);
      case "d": return x == null ? new Date(Number.NaN) : new Date(x as string);
      case "m": return new Map((x as Json[][]).map(([k, y]) => [walk(k), walk(y)]));
      case "s": return new Set((x as Json[]).map(walk));
      case "f": {
        const f = new FormData();
        for (const [k, y] of x as [string, string][]) f.append(k, y);
        return f;
      }
      case "o": return Object.fromEntries(Object.entries(x as Record<string, Json>).map(([k, y]) => [k, walk(y)]));
    }
  }
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v)) {
    const d = walk(x);
    if (d !== undefined || (x && typeof x === "object" && (x as Record<string, Json>)[TAG] === "u")) out[k] = d;
  }
  return out;
}

/** Wire format of one call. */
export type RpcRequest = { args: Json };
export type RpcError = { status: number; code: string; message: string; redirect?: string };
export type RpcResponse = {
  result?: Json;
  error?: RpcError;
  /** Set or clear the admin's session cookie. */
  session?: { set?: string; clear?: boolean };
  /** The admin should re-render the page it's on. */
  refresh?: boolean;
  /** Cache tags the call changed. */
  tags?: string[];
};
