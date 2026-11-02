# Sending email with Gmail

The website sends all of its email from **one Gmail account**: newsletters,
buyer confirmations, staff invites and password resets. This guide connects that
account. It takes about 20 minutes and needs no programming; one step runs a
command on a computer that has the project on it (ask whoever set up the site,
if that isn't you).

There are two ways to connect, and the app picks one on its own:

| | **Gmail API** (use this now) | **SMTP with an App Password** (later) |
| --- | --- | --- |
| Works on Render's free plan | **Yes** (it uses normal web traffic) | No. Free Render blocks mail ports 25/465/587 |
| Setup | Google Cloud project + a one-time sign-in | Two-step verification + a 16-letter password |
| Settings | `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `GMAIL_USER` | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` |

If both are set, the Gmail API is used. If neither is set, nothing is sent:
emails are only written to the server log, and the admin shows invite and reset
links on screen so you can pass them on yourself.

> Google does not let a website send Gmail with a simple "API key". It needs
> your permission once, through a sign-in screen. That permission is stored as a
> long code called a **refresh token**. The steps below create it.

---

## Part 1: Gmail API (works on the free plan)

Use the Gmail account that should appear as the sender, e.g.
`esetecoffee@gmail.com`. Sign in to it in your browser before you start.

### 1. Create a Google Cloud project

1. Open <https://console.cloud.google.com/>. Accept the terms if asked.
2. At the top left, click the project picker (it may say **Select a project**)
   → **New project**.
3. Project name: `Eset Coffee website`. Leave *Location* as it is.
   Click **Create**, wait a few seconds, then make sure the new project is
   selected in the picker.

Google Cloud may ask you to add billing details for some products. **The Gmail
API is free and does not need billing.** Skip any billing prompt.

### 2. Turn on the Gmail API

1. Open <https://console.cloud.google.com/apis/library/gmail.googleapis.com>
   (or ☰ menu → **APIs & Services** → **Library** → search "Gmail API").
2. Click **Gmail API** → **Enable**.

### 3. Set up the consent screen

This is the screen you will see once, when you allow the website to send.

1. ☰ menu → **APIs & Services** → **OAuth consent screen**
   (newer screens call it **Google Auth Platform** → **Branding**). Click
   **Get started** if shown.
2. **App name**: `Eset Coffee website`. **User support email**: your Gmail.
   Click **Next**.
3. **Audience**: choose **External** → **Next**.
   (If you use Google Workspace with your own domain, choose **Internal**
   instead. See the note in step 7.)
4. **Contact information**: your Gmail → **Next** → tick the agreement →
   **Continue** → **Create**.
5. Go to **Audience** (or *OAuth consent screen* → *Test users*) →
   **Add users** → type the sending Gmail address → **Save**.
6. Optional but tidy: **Data access** → **Add or remove scopes** → search
   `gmail.send` → tick `.../auth/gmail.send` → **Update** → **Save**.

### 4. Create the OAuth client

1. ☰ menu → **APIs & Services** → **Credentials** (or *Google Auth Platform*
   → **Clients**).
2. **Create credentials** → **OAuth client ID**.
3. **Application type**: **Desktop app**. Name: `Eset website mailer`.
   Click **Create**.
4. A box shows the **Client ID** (ends in `.apps.googleusercontent.com`) and
   the **Client secret** (starts with `GOCSPX-`). Copy both somewhere safe for
   the next step, or click **Download JSON**.

### 5. Get the refresh token

On a computer with the project (where `pnpm install` has been run):

1. Put the two values in `.env.local` in the project folder (this file is never
   uploaded to GitHub):
   ```
   GMAIL_CLIENT_ID=1234567890-abc.apps.googleusercontent.com
   GMAIL_CLIENT_SECRET=GOCSPX-...
   ```
2. Run:
   ```bash
   pnpm gmail:token
   ```
   (Or without editing the file:
   `pnpm gmail:token --client-id 1234…apps.googleusercontent.com --client-secret GOCSPX-…`)
3. It prints a long link. Open it in the browser where the sending Gmail is
   signed in.
4. Pick the Gmail account. Google says **"Google hasn't verified this app"**.
   That is expected: it is your own app. Click **Continue** (or **Advanced** →
   **Go to Eset Coffee website (unsafe)**).
5. Allow **"Send email on your behalf"** → **Continue**. The browser says
   **Connected**.
6. Back in the terminal you'll see:
   ```
   GMAIL_REFRESH_TOKEN=1//0g...
   ```
   Copy that line. Treat it like a password: with it anyone can send email as
   this account. You can cancel it any time at
   <https://myaccount.google.com/permissions>.

The command only asks for permission to **send** email. It cannot read, delete
or change anything in the mailbox.

### 6. Put the settings in Render

Render Dashboard → the **eset-coffee** service → **Environment** →
**Edit** and set:

| Key | Value |
| --- | --- |
| `GMAIL_CLIENT_ID` | the Client ID from step 4 |
| `GMAIL_CLIENT_SECRET` | the Client secret from step 4 |
| `GMAIL_REFRESH_TOKEN` | the token from step 5 |
| `GMAIL_USER` | the sending Gmail address, e.g. `esetecoffee@gmail.com` |

Leave `MAIL_FROM` and `MARKETING_FROM` **empty** unless you set up an alias
(below). Click **Save, rebuild and deploy**. When it is live: Admin → Email →
Campaigns should say *Sending by Gmail*. Send yourself a test from a campaign
(**Send test to me**).

For local development put the same four lines in `.env.local`.

### 7. Keep it working past 7 days (important)

While the consent screen is in **Testing**, Google cancels the refresh token
after **7 days** and email stops (the admin then shows "The Gmail refresh token
was refused"). Before relying on it:

- **Gmail account (External app):** Google Cloud → **OAuth consent screen** /
  **Audience** → **Publish app** → **Confirm**. The status becomes *In
  production*. Because the app only asks to send email from your own account,
  you can use it without Google's review; you'll keep seeing the "not verified"
  warning on the one-time sign-in, which is fine. Then run
  `pnpm gmail:token` **again** (tokens made while in Testing still expire) and
  update `GMAIL_REFRESH_TOKEN` in Render.
- **Google Workspace (your own domain):** make the app **Internal** (step 3).
  Internal apps have no 7-day limit and no warning screen.

A refresh token also stops working if you change the Google password with
"sign out everywhere", remove the app's access in your Google account, or don't
use it for 6 months. Then simply run `pnpm gmail:token` again.

### Sending from another address (optional)

Gmail always sends **from the Gmail account itself**, unless the other address
is set up in Gmail as a verified alias. To send as e.g. `news@esetcoffee.com`:

1. Gmail → ⚙ → **See all settings** → **Accounts and Import** → **Send mail
   as** → **Add another email address**, and confirm it with the code Gmail
   sends to that address.
2. In Render set `MARKETING_FROM=news@esetcoffee.com` (newsletters) and/or
   `MAIL_FROM=…` (everything else). A plain address gets the site name as the
   display name; `Name <address>` is used exactly as written.

Without an alias, Gmail replaces the address with the Gmail account, so leave
those settings empty. `MAIL_REPLY_TO` (where newsletter replies go) can be any
address.

---

## Part 2: SMTP with an App Password (after upgrading Render)

Only on a paid Render plan (Starter, $7/month); the free plan blocks the ports.
Use it instead of the Gmail API if you prefer fewer moving parts. If the
`GMAIL_*` settings are also set, those win, so delete them.

1. Turn on **2-Step Verification**: <https://myaccount.google.com/signinoptions/twosv>.
2. Create an **App Password**: <https://myaccount.google.com/apppasswords> →
   name it `Eset website` → **Create**. Copy the 16 letters (spaces don't
   matter). Google shows it only once.
3. In Render → Environment:

   | Key | Value |
   | --- | --- |
   | `SMTP_HOST` | `smtp.gmail.com` |
   | `SMTP_PORT` | `465` |
   | `SMTP_SECURE` | `true` |
   | `SMTP_USER` | the Gmail address |
   | `SMTP_PASS` | the 16-letter App Password |

An App Password stops working when you change the Google password; create a new
one then.

---

## Daily sending limits

Gmail limits how many people one account can email per day (a rolling 24
hours). Going over locks sending for up to a day, so the app stays below it:

| Account | Gmail's limit | App default (`MAIL_DAILY_LIMIT`) |
| --- | --- | --- |
| Free Gmail (`@gmail.com`) | about 500 recipients/day | **450** |
| Google Workspace | about 2,000 recipients/day | **1,800** |

- Newsletters go out up to the limit, then **wait**. Nothing is dropped: the
  rest stays queued and continues automatically on the next runs of the email
  queue (every 10 minutes, see `docs/deploy-render.md`) as the 24 hours roll
  over. The campaign page says, e.g. *"Sent 450 of 1,200 · the rest continue
  tomorrow (Gmail daily limit)"*.
- About 10% of the limit is kept free for **transactional** email (buyer
  confirmations, invites, password resets). Those always go out first and
  count toward the limit, but a big newsletter never blocks them.
- Email you send by hand from the same Gmail account also counts at Google,
  but the app can't see it. If you send a lot by hand, lower
  `MAIL_DAILY_LIMIT` (e.g. `400`).
- If Google refuses anyway ("daily user sending limit exceeded"), the app stops
  sending for that run and tries again later, without marking anyone failed.

With 1,200 subscribers on a free Gmail account, a newsletter takes three days.
For larger lists use Google Workspace or a dedicated email service.

## Your own domain (Google Workspace)

If the sending address is on your own domain through Google Workspace (e.g.
`news@esetcoffee.com`), set up the DNS records so mail isn't marked as spam:

- **SPF**: one TXT record on the domain: `v=spf1 include:_spf.google.com ~all`
  (merge with any existing `v=spf1` record; there must be only one).
- **DKIM**: Google Admin console → **Apps** → **Google Workspace** → **Gmail**
  → **Authenticate email** → **Generate new record** (2048-bit) → add the TXT
  record `google._domainkey` it shows to DNS → back in the admin console,
  **Start authentication**.
- **DMARC**: a TXT record on `_dmarc`: `v=DMARC1; p=none; rua=mailto:you@esetcoffee.com`
  to start; tighten to `p=quarantine` once reports look clean.

Plain `@gmail.com` accounts need none of this; Google signs that mail itself.

To check: send a test to a Gmail inbox → open it → ⋮ → **Show original**. SPF,
DKIM and DMARC should say **PASS**, and Gmail shows an **Unsubscribe** link
next to the sender for newsletters.

## When something goes wrong

| What you see | What to do |
| --- | --- |
| "The Gmail refresh token was refused (expired or revoked)" | Run `pnpm gmail:token` again, update `GMAIL_REFRESH_TOKEN` in Render. If it happens weekly, publish the app (step 7). |
| "Gmail sign-in failed: invalid_client" | Client ID or secret is wrong, or the client was deleted. Copy them again from Credentials. |
| "Gmail 403 … insufficient … scope" | The token was made without the send permission. Run `pnpm gmail:token` again and tick the permission. |
| "Gmail 403 … Daily user sending limit exceeded" | Google's own limit was hit. It continues by itself the next day. Consider lowering `MAIL_DAILY_LIMIT`. |
| `Error 400: redirect_uri_mismatch` during `pnpm gmail:token` | The OAuth client is not a **Desktop app**. Create a new one of that type (step 4). |
| "Access blocked: … has not completed the Google verification process" | The Gmail address is not a test user (step 3.5), or you signed in with another account. |
| Campaigns page says *Sending by nothing (not set up)* | One of the four `GMAIL_*` settings is missing in Render. |
