import "server-only";
import { refresh, updateTag } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { AccessError } from "@eset/shared/access/staff";
import { decode, encode, type RpcResponse } from "@eset/shared/codec";
import { SESSION_COOKIE, SESSION_MAX_AGE } from "@eset/shared/session-token";

// The admin's only way to data: every read and action is a call to the API
// (apps/api), server to server. The staff session lives in this app's
// httpOnly cookie and goes to the API as a Bearer token; the API answers with
// the result, or tells us to set or clear the cookie, re-render, or redirect.

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- any function signature
type Fn = (...args: any[]) => unknown;

const apiUrl = () => (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");

async function call(op: string, args: unknown[]): Promise<unknown> {
  const jar = await cookies();
  const h = await headers();
  const token = jar.get(SESSION_COOKIE)?.value;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");

  let res: Response;
  try {
    res = await fetch(`${apiUrl()}/v1/rpc/${encodeURIComponent(op)}`, {
      method: "POST",
      cache: "no-store",
      headers: {
        "content-type": "application/json",
        "x-internal-key": process.env.INTERNAL_API_KEY ?? "",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        "x-client-ip": (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "").trim(),
        "x-client-ua": h.get("user-agent") ?? "",
        ...(host ? { "x-admin-origin": `${proto}://${host}` } : {}),
      },
      body: JSON.stringify({ args: encode(args) }),
    });
  } catch (err) {
    console.error(`[api] ${op}: the API is unreachable`, err);
    throw new Error("The server is not reachable right now. Try again in a minute.");
  }

  const body = (await res.json().catch(() => ({}))) as RpcResponse;

  // Cookie changes are only allowed while answering a form or action; a page
  // render can't set cookies, so ignore the attempt there.
  if (body.session?.set || body.session?.clear) {
    try {
      if (body.session.set)
        jar.set(SESSION_COOKIE, body.session.set, {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: SESSION_MAX_AGE,
        });
      else jar.delete(SESSION_COOKIE);
    } catch {
      /* rendering: nothing to do */
    }
  }
  for (const t of body.tags ?? []) {
    try {
      updateTag(t);
    } catch {
      /* rendering */
    }
  }
  if (body.refresh) {
    try {
      refresh();
    } catch {
      /* rendering: the page is being drawn fresh anyway */
    }
  }

  const e = body.error;
  if (e) {
    if (e.code === "redirect" && e.redirect) redirect(e.redirect);
    if (e.status === 401 && e.code === "signed_out") {
      try {
        jar.delete(SESSION_COOKIE);
      } catch {
        /* rendering */
      }
      redirect("/admin/login");
    }
    if (e.status === 403) throw new AccessError(e.message);
    throw new Error(e.message || `The API answered ${res.status}.`);
  }
  return decode(body.result ?? null);
}

/**
 * A public read with nothing about the visitor, so it can sit inside "use
 * cache" (brand, site name, page text). Saves made here refresh it at once
 * (the API returns the changed tags); changes made elsewhere within minutes.
 */
export async function read<F extends Fn>(name: string, args: Parameters<F>) {
  const res = await fetch(`${apiUrl()}/v1/rpc/${encodeURIComponent(name)}`, {
    method: "POST",
    cache: "no-store",
    headers: { "content-type": "application/json", "x-internal-key": process.env.INTERNAL_API_KEY ?? "" },
    body: JSON.stringify({ args: encode(args) }),
  });
  const body = (await res.json().catch(() => ({}))) as RpcResponse;
  if (body.error) throw new Error(`[api] ${name}: ${body.error.message || res.status}`);
  return decode(body.result ?? null) as Awaited<ReturnType<F>>;
}

/** A typed wrapper for one API operation (same arguments, same result). */
export function op<F extends Fn>(name: string) {
  return ((...args: Parameters<F>) => call(name, args)) as (...args: Parameters<F>) => Promise<Awaited<ReturnType<F>>>;
}

/** Calls an API operation from a server action. */
export function act<F extends Fn>(name: string, args: Parameters<F>) {
  return call(name, args) as Promise<Awaited<ReturnType<F>>>;
}
