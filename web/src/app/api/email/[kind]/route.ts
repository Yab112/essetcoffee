// Emails sent before the API moved out link here (/api/email/c, /o,
// /unsubscribe). Forward them to the API, keeping the method (307), so old
// tracking and one-click unsubscribe links keep working.

const KINDS = new Set(["c", "o", "unsubscribe"]);

function forward(request: Request, kind: string) {
  if (!KINDS.has(kind)) return new Response("Not found", { status: 404 });
  const api = (process.env.API_PUBLIC_URL ?? process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");
  const t = new URL(request.url).searchParams.get("t") ?? "";
  return Response.redirect(`${api}/email/${kind}?t=${encodeURIComponent(t)}`, 307);
}

export async function GET(request: Request, ctx: RouteContext<"/api/email/[kind]">) {
  return forward(request, (await ctx.params).kind);
}

export async function POST(request: Request, ctx: RouteContext<"/api/email/[kind]">) {
  return forward(request, (await ctx.params).kind);
}
