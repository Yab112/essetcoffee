import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@eset/shared/session-token";

// Optimistic gate: a signed session cookie must be present. The real check —
// session still valid, account active, permission held — happens in the API
// on every call. Sign-in, first-owner setup and the invite and
// password-reset links are reachable without a session.

const PUBLIC = ["/admin/login", "/admin/setup", "/admin/accept-invite", "/admin/reset-password", "/admin/forgot-password"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC.includes(pathname)) return NextResponse.next();
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    const login = new URL("/admin/login", request.url);
    if (pathname !== "/admin") login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
