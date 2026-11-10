# Eset Coffee

The Eset Coffee website, the guest pages opened from table QR codes, and the admin dashboard the company runs it all from.

It is **one Next.js app** with three parts. They share one database and one deploy, so there is nothing to keep in sync between them.

| Part | Where | Code |
| --- | --- | --- |
| **Website** — public, in English, Amharic, Arabic and Chinese | `/{lang}/…` (`/en`, `/am`, `/ar`, `/zh`) | `src/app/(site)`, `src/components/site` |
| **Guest pages** — only reached from the table QR codes, never linked from the website, not indexed | `/feedback` (guest questionnaire), `/menu` (café menu) | `src/app/(app)/feedback`, `src/app/(app)/menu`, `src/components/feedback` |
| **Admin dashboard** — staff only, sign-in required | `/admin` | `src/app/(app)/admin`, `src/components/admin` |
| **Backend** — server actions, API routes, database, email | `/api/…` and server actions | `src/server`, `src/app/api`, `src/lib` |

**Stack:** Next.js 16 (App Router, Cache Components) · React 19 · TypeORM + Postgres · Tailwind CSS v4 · shadcn/ui · Zod · jose · Three.js (the bag section on the home page)

## What each part does

**Website** — home (space-to-farm intro, the jute-bag-to-bean 3D section, world map), coffees and lots, origins, quality, export, about, journal, meeting booking, contact and buyer requests, newsletter. All of its text, photos and listings are edited from the admin.

**Guest pages**
- `/feedback` — the guest-satisfaction questionnaire (Amharic by default, English switch).
- `/menu` — the café menu on a phone, English / Amharic, with sold-out items marked.
- The QR codes for both are printed from the admin (Guest feedback → QR code, Café → Menu QR code).
- To serve the questionnaire on its own address (for example `feedback.esetcoffee.com`), point that host at this app and add it to `FEEDBACK_HOSTS`: its `/` then opens the form.

**Admin (`/admin`)**
- **Overview, Inquiries** (buyer requests), **Approvals** (website changes wait for a second person).
- **Website:** coffees, origins, journal, team, page text in four languages, photos, brand, settings.
- **Email:** campaigns (write, test, approve, send) and subscribers.
- **Guest feedback:** insights, responses, categories, QR code.
- **Café:** menu sections and items (prices, sizes, labels, photos, sold out, hidden), menu QR code.
- **Access:** staff accounts and invites, roles, permissions, and an audit log of every sign-in and change.

## Getting started

```bash
pnpm install
cp .env.example .env.local   # then fill in the values
docker run -d --name guest-feedback-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=guest_feedback -p 54329:5432 postgres:17-alpine
pnpm dev
```

- Website: http://localhost:3000
- Guest pages: http://localhost:3000/feedback and http://localhost:3000/menu
- Admin: http://localhost:3000/admin. The first time, open `/admin/setup` and use `ADMIN_PASSWORD` as the setup key to create the first owner; everyone else is invited from Access → Staff.

Tables are created on first start while `DB_SYNCHRONIZE` is not `false`.

Optional data: `pnpm db:seed-content` (website content), `pnpm db:seed-demo 60` (60 sample feedback responses).

## Checks

```bash
pnpm lint
pnpm typecheck
pnpm build
pnpm test:mail
```

## Environment and deploy

Every variable is described in [`.env.example`](.env.example).

- Deploy: [docs/deploy-render.md](docs/deploy-render.md)
- Email through Gmail: [docs/email-gmail.md](docs/email-gmail.md)
- Hero imagery and 3D credits: [docs/hero-imagery.md](docs/hero-imagery.md), [docs/3d-credits.md](docs/3d-credits.md)

Before going live: set `DB_SYNCHRONIZE=false` once migrations are in place, use a long random `ADMIN_PASSWORD` and `SESSION_SECRET`, and remove any demo staff accounts.

## Project structure

```
src/
  app/
    (site)/[lang]/     website pages
    (app)/feedback/    guest questionnaire (QR)
    (app)/menu/        café menu (QR)
    (app)/admin/       admin: sign-in, setup, invites, and (dashboard)/ for every admin page
    api/               health, admin CSV/email exports, email tracking and unsubscribe, cron
  components/
    site/              website UI (bag/ is the 3D section)
    feedback/          guest questionnaire UI
    admin/             dashboard UI
    ui/                shadcn/ui
  server/              server actions (every one checks the signed-in staff member's permission)
  lib/
    access/            permissions, roles, staff sessions, audit log
    db/                TypeORM data source and entities
    data/              queries for pages
    email/             mail transports, queue, campaigns
    i18n/              website languages and dictionaries
  proxy.ts             language redirects for the website; admin sign-in gate
scripts/               seed data, Gmail token, hero image pipeline
docs/                  deploy and setup guides
tests/                 mail transport and queue tests
```
