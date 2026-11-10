# Eset Coffee

Three apps, deployed separately, in one repository:

| App | What | Where it runs | Address |
| --- | --- | --- | --- |
| [`apps/web`](apps/web) | The public website (English, Amharic, Arabic, Chinese) and the guest pages opened from the table QR codes: `/feedback` and `/menu` | Vercel | essetcoffee.com |
| [`apps/admin`](apps/admin) | The staff dashboard | Vercel (its own project) | admin.essetcoffee.com |
| [`apps/api`](apps/api) | The backend: database, email, permissions, audit log, uploads | Render | api.essetcoffee.com |
| [`packages/shared`](packages/shared) | Code all three use: types, permission list, questionnaire, translations, email rendering | — | — |

- Only the API has the database, email and Cloudinary secrets. The website and the admin call it over HTTP, server to server, with a shared key (`INTERNAL_API_KEY`). Browsers never call the API, except for email links (open pixel, click redirect, one-click unsubscribe).
- The website has no admin code at all: essetcoffee.com/admin is a 404.
- The guest pages are not linked from the website and are hidden from search engines. They are reached from the QR codes printed in the admin.

**Stack:** Next.js 16 (website, admin) · Fastify 5 + TypeORM + Postgres (API) · Tailwind CSS v4 · shadcn/ui · Zod · Three.js (the bag section)

## How a request flows

- **Website reads** (coffees, page text, photos, the menu) are cached by Next.js. When the admin saves, the API tells the website which content changed (`POST /api/revalidate` with `REVALIDATE_SECRET`). The next visit shows the change.
- **Guest forms** (feedback, buyer requests, newsletter) are server actions on the website. They forward the form to the API with the visitor's address, for spam limits.
- **The admin** keeps the staff session in its own httpOnly cookie and sends it to the API as a Bearer token. The API checks the session and the permission on every call, and writes the audit log.

Every API operation is listed in [`apps/api/src/rpc/registry.ts`](apps/api/src/rpc/registry.ts) and marked public or staff-only. Nothing else is reachable. The admin and website wrappers have the same names and paths as the API functions they call (for example, `apps/admin/src/lib/data/menu.ts` calls `lib/data/menu#getMenu`). Their types come from the API code, so a change on one side is a type error on the other.

## Getting started

```bash
pnpm install
cp apps/api/.env.example apps/api/.env.local       # fill in DATABASE_URL, secrets
cp apps/web/.env.example apps/web/.env.local       # same INTERNAL_API_KEY and REVALIDATE_SECRET
cp apps/admin/.env.example apps/admin/.env.local   # same INTERNAL_API_KEY and SESSION_SECRET
docker run -d --name guest-feedback-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=guest_feedback -p 54329:5432 postgres:17-alpine
pnpm dev                                           # API :4000, website :3000, admin :3001
```

- Website: http://localhost:3000. Guest pages: http://localhost:3000/feedback and http://localhost:3000/menu.
- Admin: http://localhost:3001. The first time, open `/admin/setup` and use `ADMIN_PASSWORD` (on the API) as the setup key to create the first owner. Everyone else is invited from Access → Staff.
- Sample data: `pnpm --filter @eset/api db:seed-content` and `pnpm --filter @eset/api db:seed-demo 60`.

The website is built from API data, so start the API before `pnpm --filter @eset/web build`.

## Checks

```bash
pnpm typecheck
pnpm lint
pnpm build
pnpm test        # API mail tests
```

## Deploy

See [docs/deploy.md](docs/deploy.md). Email setup is in [docs/email-gmail.md](docs/email-gmail.md).

## Project structure

```
apps/
  api/src/
    index.ts, server.ts   start-up, HTTP routes (rpc, health, cron, email links)
    rpc/                  the operation list and the dispatcher
    core/                 request context, errors, cache + website refresh
    ops/                  actions (save a coffee, invite staff, submit feedback, …)
    lib/                  database entities, reads, permissions, email, approvals
  web/src/
    app/(site)/[lang]/    website pages
    app/(app)/feedback/   guest questionnaire (QR)
    app/(app)/menu/       café menu (QR)
    lib/api.ts            the API client; lib/data, lib/content: cached reads
  admin/src/
    app/admin/            sign-in, setup, invites, and (dashboard)/ for every admin page
    lib/api.ts            the API client; lib/**: wrappers with the API's names
    server/               server actions → API
packages/shared/src/      types, permissions, questionnaire, translations, email rendering, codec
```
