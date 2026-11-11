import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale, LOCALE_HEADER, type Locale } from "@eset/core/i18n/config";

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

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * /menu?lang=am&item=<id> is served by a page that has the language and the
 * open item in its path (app/(app)/menu/v/[lang]/[item]), so each one is a
 * cached, complete page: it shows without waiting for JavaScript.
 */
function menu(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const lang = q.get("lang") === "am" ? "am" : "en";
  const item = q.get("item");
  const id = item && UUID.test(item) ? item.toLowerCase() : null;
  if (lang === "en" && !id) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = `/menu/v/${lang}/${id ?? "-"}`;
  url.search = "";
  return NextResponse.rewrite(url);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The guest feedback form and the café menu (both opened from table QR codes) live outside /{locale}.
  if (pathname === "/menu") return menu(request);
  if (pathname.startsWith("/feedback") || pathname.startsWith("/menu/") || pathname.startsWith("/api")) return NextResponse.next();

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

