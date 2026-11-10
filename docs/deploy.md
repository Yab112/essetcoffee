# Deploying Eset Coffee

Three services. Deploy the API first, because the website is built from its data.

| Service | Host | Root directory | Address |
| --- | --- | --- | --- |
| API (`apps/api`) | Render, from `render.yaml` | repo root | api.essetcoffee.com |
| Website (`apps/web`) | Vercel project 1 | `apps/web` | essetcoffee.com |
| Admin (`apps/admin`) | Vercel project 2 | `apps/admin` | admin.essetcoffee.com |

Three secrets connect them. Generate each one once and paste the same value everywhere it's listed:

| Secret | API | Website | Admin |
| --- | --- | --- | --- |
| `INTERNAL_API_KEY` (32+ chars, `openssl rand -base64 36`) | ✓ | ✓ | ✓ |
| `REVALIDATE_SECRET` (`openssl rand -base64 24`) | ✓ | ✓ | |
| `SESSION_SECRET` (32+ chars) | ✓ | | ✓ |

## 1. API on Render

1. Render → **New → Blueprint** → this repository. It reads `render.yaml` and creates `eset-api`.
2. Fill in the values marked `sync: false`. Each one is explained in `apps/api/.env.example`:
   - `DATABASE_URL`: Supabase → Connect → Session pooler (port 5432). URL-encode special characters in the password.
   - `SITE_URL` and `NEXT_PUBLIC_SITE_URL`: the website's address.
   - `ADMIN_BASE_URL`: the admin's address (used in invite and reset emails).
   - `API_PUBLIC_URL`: the API's own address (used in email tracking and unsubscribe links).
   - `WEB_REVALIDATE_URL`: `<website address>/api/revalidate`.
   - Email: `SMTP_*` on a paid plan, or `GMAIL_*` on the free plan (see `docs/email-gmail.md`).
   - `CLOUDINARY_URL` for photo uploads, and `ADMIN_PASSWORD` (the first-owner setup key).
3. Copy the generated `INTERNAL_API_KEY`, `REVALIDATE_SECRET` and `SESSION_SECRET` from Render. The two Vercel projects need them.
4. Check that `https://<api>/health` answers `{"ok":true,"db":"up"}`.

On a paid plan the API runs the email queue every minute by itself. On the free plan it sleeps after 15 minutes without traffic. `.github/workflows/keep-warm.yml` pings `/health` and runs the queue every 10 minutes: set the `KEEP_WARM_URL` variable and the `CRON_SECRET` secret in GitHub.

## 2. Website on Vercel

1. Vercel → **Add New → Project** → this repository → **Root Directory: `apps/web`**. Vercel detects Next.js and the pnpm workspace.
2. Environment variables (see `apps/web/.env.example`):
   - `API_URL`: the API's address.
   - `API_PUBLIC_URL`: the same address. It forwards old email links.
   - `INTERNAL_API_KEY` and `REVALIDATE_SECRET`.
   - `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_BUSINESS_NAME`.
   - `FEEDBACK_HOSTS`, if a subdomain such as feedback.esetcoffee.com should open the questionnaire at `/`.
3. Deploy, then add the domain (essetcoffee.com, and www).

## 3. Admin on Vercel

1. A second Vercel project from the same repository → **Root Directory: `apps/admin`**.
2. Environment variables (see `apps/admin/.env.example`):
   - `API_URL` and `INTERNAL_API_KEY`.
   - `SESSION_SECRET`.
   - `NEXT_PUBLIC_SITE_URL`: the website's address, for QR codes and "view on website" links.
   - `NEXT_PUBLIC_BUSINESS_NAME`.
3. Deploy, then add admin.essetcoffee.com. Open `/admin/setup` once to create the first owner with the setup key.

## Before going live

- Set `DB_SYNCHRONIZE=false` once migrations are in place.
- Use a long random `ADMIN_PASSWORD`, and remove the demo staff account.
- In Vercel, under Settings → Deployment Protection, you can also protect the admin's preview deployments.
