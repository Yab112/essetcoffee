import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale, LOCALE_HEADER, type Locale } from "@/lib/i18n/config";
import { SESSION_COOKIE, verifySession } from "@/lib/session-token";

// Hosts that only serve the guest feedback form (the address printed on the
// existing QR codes). On these hosts "/" shows the form instead of the website.
const FEEDBACK_HOSTS = (process.env.FEEDBACK_HOSTS ?? "")
  .split(",")
  .map((h) => h.trim().toLowerCase())
  .filter(Boolean);

function preferredLocale(request: NextRequest): Locale {
  const cookie = request.cookies.get("NEXT_LOCALE")?.value;
  if (isLocale(cookie)) return cookie;
  const header = request.headers.get("accept-language") ?? "";
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { lang: tag.toLowerCase().split("-")[0], q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { lang } of ranked) if (isLocale(lang)) return lang;
  return DEFAULT_LOCALE;
}

const PUBLIC_ADMIN = ["/admin/login", "/admin/setup", "/admin/accept-invite", "/admin/reset-password", "/admin/forgot-password"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Admin: optimistic gate (a signed cookie must be present). The real check —
  // session still valid, account active, permission held — happens on the
  // server in requireStaff(). Sign-in, first-owner setup and the invite and
  // password-reset links are reachable without a session.
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    if (PUBLIC_ADMIN.some((p) => pathname === p)) return NextResponse.next();
    const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
    if (!session) {
      const login = new URL("/admin/login", request.url);
      if (pathname !== "/admin") login.searchParams.set("next", pathname);
      return NextResponse.redirect(login);
    }
    return NextResponse.next();
  }

  // The guest feedback form and the café menu (both opened from table QR codes) live outside /{locale}.
  if (pathname.startsWith("/feedback") || pathname === "/menu" || pathname.startsWith("/api")) return NextResponse.next();

  const host = (request.headers.get("host") ?? "").toLowerCase();
  if (pathname === "/" && FEEDBACK_HOSTS.includes(host)) {
    return NextResponse.rewrite(new URL("/feedback", request.url));
  }

  // Website: every page lives under /{locale}. Remember an explicit choice.
  const first = pathname.split("/")[1];
  if (isLocale(first)) {
    // Tells app/global-not-found.tsx (which gets no params) which language an unknown address is in.
    const headers = new Headers(request.headers);
    headers.set(LOCALE_HEADER, first);
    const res = NextResponse.next({ request: { headers } });
    if (request.cookies.get("NEXT_LOCALE")?.value !== first) {
      res.cookies.set("NEXT_LOCALE", first, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    }
    return res;
  }

  const url = request.nextUrl.clone();
  url.pathname = `/${preferredLocale(request)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next internals and any file with an extension (images, icons, robots.txt…).
  matcher: ["/((?!_next/|.*\\.[\\w]+$).*)"],
};

