/**
 * Gets a Gmail refresh token for the account the website sends email from.
 *
 *   pnpm gmail:token
 *   pnpm gmail:token --client-id 123.apps.googleusercontent.com --client-secret GOCSPX-…
 *
 * Reads GMAIL_CLIENT_ID / GMAIL_CLIENT_SECRET from the environment or
 * .env.local unless given as flags. Opens a small server on 127.0.0.1, prints
 * Google's consent link, waits for you to approve in the browser, swaps the
 * code for tokens and prints the refresh token. Nothing is written to disk.
 *
 * The OAuth client must be of type "Desktop app" (Google Cloud → APIs &
 * Services → Credentials). See docs/email-gmail.md.
 */
import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const SCOPE = "https://www.googleapis.com/auth/gmail.send";
const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

function flag(name: string) {
  const args = process.argv.slice(2);
  const i = args.findIndex((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (i < 0) return undefined;
  const a = args[i];
  return a.includes("=") ? a.slice(a.indexOf("=") + 1) : args[i + 1];
}

const clientId = flag("client-id") || process.env.GMAIL_CLIENT_ID;
const clientSecret = flag("client-secret") || process.env.GMAIL_CLIENT_SECRET;
const port = Number(flag("port") || 0);

if (!clientId || !clientSecret) {
  console.error(
    [
      "Missing the OAuth client id and secret.",
      "",
      "Either put them in .env.local:",
      "  GMAIL_CLIENT_ID=…apps.googleusercontent.com",
      "  GMAIL_CLIENT_SECRET=GOCSPX-…",
      "or pass them:",
      "  pnpm gmail:token --client-id … --client-secret …",
      "",
      "Create them in Google Cloud → APIs & Services → Credentials → Create credentials → OAuth client ID → Desktop app.",
      "Step by step: docs/email-gmail.md",
    ].join("\n"),
  );
  process.exit(1);
}

const b64url = (b: Buffer) => b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const state = b64url(randomBytes(16));
const verifier = b64url(randomBytes(32));
const challenge = b64url(createHash("sha256").update(verifier).digest());

const page = (title: string, body: string) =>
  `<!doctype html><meta charset="utf-8"><title>${title}</title><body style="font:16px system-ui;max-width:36rem;margin:4rem auto;padding:0 1rem"><h1 style="font-size:1.4rem">${title}</h1><p>${body}</p>`;

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  if (url.pathname !== "/") {
    res.writeHead(404).end();
    return;
  }
  const error = url.searchParams.get("error");
  const code = url.searchParams.get("code");
  if (error || !code || url.searchParams.get("state") !== state) {
    res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" }).end(page("Not connected", `Google said: ${error ?? "no code"}. Close this tab and run <code>pnpm gmail:token</code> again.`));
    console.error(`\nGoogle did not give permission (${error ?? "no code / wrong state"}). Run the command again.`);
    finish(1);
    return;
  }
  try {
    const r = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri(), grant_type: "authorization_code", code_verifier: verifier }),
    });
    const json = (await r.json()) as { refresh_token?: string; scope?: string; error?: string; error_description?: string };
    if (!r.ok || !json.refresh_token) throw new Error(json.error_description || json.error || `HTTP ${r.status}, no refresh token in the answer`);
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(page("Connected", "Done. Go back to the terminal to copy the refresh token, then close this tab."));
    console.log(
      [
        "",
        "Connected. Your refresh token:",
        "",
        `  GMAIL_REFRESH_TOKEN=${json.refresh_token}`,
        "",
        "Next:",
        "  1. Local: add that line to .env.local (with GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET",
        "     and GMAIL_USER=<the Gmail address you just approved>). .env.local is not in git.",
        "  2. Render: Dashboard → eset-coffee → Environment → set the same four values → Save.",
        "     Render redeploys on its own.",
        "",
        "Keep the token secret: it lets anyone send email as this account.",
        "If the consent screen is still in Testing, the token stops working after 7 days;",
        "publish the app (docs/email-gmail.md, step 7) to keep it working.",
      ].join("\n"),
    );
    finish(0);
  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/html; charset=utf-8" }).end(page("Not connected", "Swapping the code failed. See the terminal."));
    console.error(`\nSwapping the code for a token failed: ${err instanceof Error ? err.message : err}`);
    finish(1);
  }
});

const redirectUri = () => `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

function finish(code: number) {
  setTimeout(() => {
    server.close();
    process.exit(code);
  }, 200);
}

server.listen(port, "127.0.0.1", () => {
  const auth = new URL(AUTH_URL);
  auth.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: SCOPE,
    access_type: "offline",
    prompt: "consent",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();
  console.log(
    [
      "Open this link in a browser where you are signed in to the Gmail account that should send the emails:",
      "",
      `  ${auth.toString()}`,
      "",
      "Approve \"Send email on your behalf\". If Google warns that the app isn't verified,",
      "click Advanced → Go to … (unsafe): it is your own app.",
      "",
      `Waiting for Google on ${redirectUri()} … (Ctrl+C to stop)`,
    ].join("\n"),
  );
});

setTimeout(() => {
  console.error("\nNo answer from Google within 10 minutes. Run the command again.");
  finish(1);
}, 10 * 60 * 1000).unref();
