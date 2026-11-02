import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Signed, stateless tokens for links inside emails: unsubscribe, open pixel
// and click redirect. HMAC-SHA256 with EMAIL_TOKEN_SECRET (falls back to
// SESSION_SECRET), truncated to 128 bits. Unsubscribe links never expire.

function secret() {
  const s = process.env.EMAIL_TOKEN_SECRET || process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("Set SESSION_SECRET (or EMAIL_TOKEN_SECRET), at least 32 characters.");
  return s;
}

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64url");
const unb64 = (s: string) => Buffer.from(s, "base64url").toString("utf8");
const sig = (purpose: string, data: string) => createHmac("sha256", secret()).update(`${purpose}\n${data}`).digest().subarray(0, 16).toString("base64url");

function sign(purpose: string, data: string) {
  return `${b64(data)}.${sig(purpose, data)}`;
}

function verify(purpose: string, token: string | null | undefined): string | null {
  if (!token || token.length > 4000) return null;
  const [payload, mac] = token.split(".");
  if (!payload || !mac) return null;
  let data: string;
  try {
    data = unb64(payload);
  } catch {
    return null;
  }
  const want = Buffer.from(sig(purpose, data));
  const got = Buffer.from(mac);
  return want.length === got.length && timingSafeEqual(want, got) ? data : null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Unsubscribe token: who, and (optionally) which campaign it came from. */
export const unsubscribeToken = (subscriberId: string, campaignId?: string | null) => sign("unsub", `${subscriberId}:${campaignId ?? ""}`);

export function readUnsubscribeToken(token: string | null | undefined) {
  const data = verify("unsub", token);
  if (!data) return null;
  const [subscriberId, campaignId] = data.split(":");
  if (!UUID.test(subscriberId)) return null;
  return { subscriberId, campaignId: campaignId && UUID.test(campaignId) ? campaignId : null };
}

export const openToken = (sendId: string) => sign("open", sendId);
export function readOpenToken(token: string | null | undefined) {
  const id = verify("open", token);
  return id && UUID.test(id) ? id : null;
}

/** Click token binds the send row to the exact destination, so it is never an open redirect. */
export const clickToken = (sendId: string, url: string) => sign("click", `${sendId} ${url}`);
export function readClickToken(token: string | null | undefined) {
  const data = verify("click", token);
  if (!data) return null;
  const i = data.indexOf(" ");
  const sendId = data.slice(0, i);
  const url = data.slice(i + 1);
  return UUID.test(sendId) && /^https?:\/\//i.test(url) ? { sendId, url } : null;
}
