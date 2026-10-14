# Guest Feedback

A bilingual (Amharic / English) guest-satisfaction questionnaire for a café or restaurant, plus an admin dashboard for reviewing, categorizing and following up on responses. Built from `Guest_Satisfaction_Questionnaire_Cafe_Restaurant.docx`.

One Next.js app is both frontend and backend: pages, Server Actions and a route handler talk to Postgres through TypeORM.

**Stack:** Next.js 16 (App Router, Cache Components) · React 19 · TypeORM + Postgres · Tailwind CSS v4 · shadcn/ui · Recharts · Zod · jose

## Features

**Guest form (`/`)**
- All 14 questions from the questionnaire: 10 ratings (1–5, shown as faces), would return, would recommend, what to improve, what they liked, plus visit date
- Amharic by default with a one-tap English switch (the choice is remembered); every question also shows its translation underneath
- Mobile-first, with large tap targets, a sticky progress bar, inline validation that scrolls to the first missing answer, dark mode, and a thank-you screen
- A honeypot field to filter out spam bots

**Admin (`/admin`)**
- Overview: total responses, weekly trend, average satisfaction, would-return and would-recommend rates, score per question, focus areas (lowest scores), sentiment split, breakdown by category, latest feedback
- Feedback inbox: status tabs (New / In review / Resolved / Archived), full-text search, filters for category, sentiment and starred, four sort orders, pagination
- Bulk actions: set status, categorize, star or delete many responses at once
- Detail view: every answer, a bar for each rating, status, category (with a hint based on low scores), internal notes, star, delete
- Categories: create, edit and delete with colors (six defaults are added on first run)
- CSV export (UTF-8 with BOM, so Excel shows Amharic correctly)
- Responsive layout with a collapsible sidebar, and dark mode

## Getting started

```bash
pnpm install
cp .env.example .env.local   # then fill in the values
pnpm dev
```

- Guest form: http://localhost:3000
- Admin: http://localhost:3000/admin (log in with `ADMIN_USERNAME` / `ADMIN_PASSWORD`)

Tables are created automatically on first request (`DB_SYNCHRONIZE=true`).

Local Postgres via Docker:

```bash
docker run -d --name guest-feedback-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=guest_feedback -p 5432:5432 postgres:17-alpine
pnpm db:seed-demo 60   # optional: insert 60 fake responses
```

## Environment variables

| Name | Description |
| --- | --- |
| `DATABASE_URL` | Postgres connection string |
| `DATABASE_SSL` | `true` for hosted Postgres (Supabase, Neon, …) |
| `DB_SYNCHRONIZE` | `true` creates or updates tables from the entities on startup |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | Admin login |
| `SESSION_SECRET` | 32+ random characters (`openssl rand -base64 32`) |
| `NEXT_PUBLIC_BUSINESS_NAME` | Name shown on the form and in the admin |

## Deploying to Vercel with Supabase

1. Import this repo in Vercel (framework preset: Next.js).
2. In Supabase, open **Connect → Transaction pooler** and copy the URI (port `6543`). Use the pooler, not `db.<ref>.supabase.co`: the direct host is IPv6-only, and Vercel functions can't reach it. URL-encode special characters in the password (for example `]` becomes `%5D`).
3. Add the environment variables above in Vercel, with `DATABASE_SSL=true`.
4. Deploy and open `/admin` once to create the tables and default categories.
5. Optional: once the schema is stable, set `DB_SYNCHRONIZE=false`.

The app connects to Postgres directly, so it doesn't need the Supabase anon or service-role keys.

## Project structure

```
src/
  app/
    page.tsx                  guest form
    actions.ts                submitFeedback server action
    admin/
      login/                  sign-in page
      (dashboard)/            sidebar layout, overview, feedback, categories
      actions.ts              admin mutations (auth-checked)
    api/admin/export/         CSV export
  components/
    feedback/                 guest form UI
    admin/                    dashboard UI
    ui/                       shadcn/ui
  lib/
    questions.ts              questionnaire content (am/en)
    validation.ts             zod schemas, statuses
    db/                       TypeORM data source + EntitySchemas
    data/feedback.ts          admin queries (auth-checked)
    auth.ts, session-token.ts JWT cookie session
  proxy.ts                    redirects /admin to login when signed out
```
