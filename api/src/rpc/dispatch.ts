import { decode, encode, type RpcResponse } from "@eset/core/codec";
import { AccessError } from "@eset/core/access/staff";
import { flushInvalidations } from "@api/core/cache";
import { ctx, runWithCtx, type RequestCtx } from "@api/core/context";
import { ApiError, RedirectSignal } from "@api/core/errors";
import { requireStaff } from "@api/lib/access/staff";
import { isMissingSchema, repairSchema } from "@api/lib/db";
import { getOp } from "./registry";

const isProd = process.env.NODE_ENV === "production";

/** Runs one call and shapes the answer (result, or error, plus cookie instructions for the admin). */
export async function dispatch(name: string, rawArgs: unknown, c: RequestCtx): Promise<{ status: number; body: RpcResponse }> {
  const op = getOp(name);
  if (!op) return { status: 404, body: { error: { status: 404, code: "unknown_op", message: `Unknown operation ${name}` } } };
  return runWithCtx(c, async () => {
    try {
      const args = decode<unknown[]>(rawArgs as never);
      if (!Array.isArray(args)) throw new ApiError(400, "bad_request", "Arguments must be a list.");
      if (op.access === "staff") await requireStaff(op.perm);
      let result: unknown;
      try {
        result = await op.fn(...args);
      } catch (err) {
        // A column or table went missing (see repairSchema): put it back and try once more.
        if (!isMissingSchema(err) || !(await repairSchema())) throw err;
        console.warn(`[rpc] ${name}: missing column or table, schema repaired, retrying`);
        result = await op.fn(...args);
      }
      // Tell the website before answering, so "saved" in the admin means the site already shows it.
      if (ctx().tags.size) await flushInvalidations();
      return { status: 200, body: { result: encode(result), ...meta() } };
    } catch (err) {
      if (err instanceof RedirectSignal) return { status: 200, body: { error: { status: 303, code: "redirect", message: "", redirect: err.to }, ...meta() } };
      if (err instanceof ApiError) return { status: err.status, body: { error: { status: err.status, code: err.code, message: err.message }, ...meta() } };
      if (err instanceof AccessError) return { status: 403, body: { error: { status: 403, code: "forbidden", message: err.message }, ...meta() } };
      console.error(`[rpc] ${name} failed`, err);
      const message = isProd ? "Something went wrong on the server. Try again." : err instanceof Error ? err.message : String(err);
      return { status: 500, body: { error: { status: 500, code: "server_error", message } } };
    }
  });
}

function meta(): Pick<RpcResponse, "session" | "refresh" | "tags"> {
  const c = ctx();
  const out: Pick<RpcResponse, "session" | "refresh" | "tags"> = {};
  if (c.session.set || c.session.clear) out.session = c.session;
  if (c.refresh) out.refresh = true;
  if (c.tags.size) out.tags = [...c.tags];
  return out;
}
