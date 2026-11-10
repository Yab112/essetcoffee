import { SignJWT, jwtVerify } from "jose";

// Edge-safe helpers shared by proxy.ts and server code. The signed cookie only
// says "staff member X, session Y"; the database decides whether that session
// is still valid (not expired, revoked, or belonging to a disabled account).

export const SESSION_COOKIE = "eset_staff";
export const SESSION_MAX_AGE = 60 * 60 * 12; // 12 hours

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters.");
  return new TextEncoder().encode(s);
}

export async function signSession(userId: string, sessionId: string) {
  return new SignJWT({ sub: userId, sid: sessionId, kind: "staff" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secret());
}

export async function verifySession(token: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    return payload.kind === "staff" && typeof payload.sub === "string" && typeof payload.sid === "string"
      ? { userId: payload.sub, sessionId: payload.sid }
      : null;
  } catch {
    return null;
  }
}
