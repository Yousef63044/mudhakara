<div dir="rtl">

# مُذاكرة · Mudhakara

**منظّم دراسة جامعي عربي بالكامل (RTL) مبني بـ Next.js و PostgreSQL.**

</div>

A study planner for university students: real accounts, courses, exams and assignments with dates, a dashboard with a live countdown to the nearest exam, and study-session logging with hours per course. Every screen reads and writes through a JSON API, and every record lives in PostgreSQL.

The interface is Arabic, right-to-left, and designed to be read on a phone between two lectures.

![لوحة التحكم](docs/screenshots/dashboard.png)

---

## Contents

- [What it does](#what-it-does)
- [Screenshots](#screenshots)
- [Stack](#stack)
- [Run it locally](#run-it-locally)
- [Use a real PostgreSQL server](#use-a-real-postgresql-server)
- [Database schema](#database-schema)
- [API](#api)
- [Project structure](#project-structure)
- [Scripts](#scripts)
- [Tests](#tests)
- [Security notes](#security-notes)
- [Deploying](#deploying)
- [Design notes](#design-notes)
- [What I would add next](#what-i-would-add-next)

---

## What it does

| Area | Behaviour |
| --- | --- |
| Accounts | Email + password sign-up and sign-in. Passwords are hashed with `scrypt`; sessions are random 256-bit tokens stored only as SHA-256 hashes in an httpOnly cookie. |
| Courses | Name, code, instructor, colour, credits, semester, target hours. Each card shows logged hours against the target, open assignments and the next exam. |
| Exams | Date and time, duration, room, weight in the final grade. The dashboard counts down to the nearest one to the second. |
| Assignments | A three-column board (waiting / in progress / done) with drag-and-drop, priorities and due dates. Overdue work is flagged in red everywhere it appears. |
| Study sessions | Log a session with course, date, minutes and a 1–5 focus rating. The dashboard totals them per day, per week and per course. |
| Dashboard | Countdown card, weekly minutes, streak, open assignments, overdue count, hours per course, a 14-day activity chart and the next exams. |
| Demo mode | One button creates (or reuses) a seeded semester and signs you in, so the project can be reviewed without typing anything. |

The demo account is `demo@mudhakara.app` / `Demo1234!` — it is created inside this app's own database by `npm run db:seed` or by the "try the demo" button.

## Screenshots

| | |
| --- | --- |
| ![Landing](docs/screenshots/landing.png) | ![Sign in](docs/screenshots/login.png) |
| Landing page | Sign in, with the one-click demo account |
| ![Courses](docs/screenshots/courses.png) | ![Exams](docs/screenshots/exams.png) |
| Courses with per-course progress rings | Exams grouped by month, each with its own countdown |
| ![Assignments](docs/screenshots/assignments.png) | ![Sessions](docs/screenshots/sessions.png) |
| Assignment board | Study sessions grouped by day |
| ![Dark mode](docs/screenshots/dashboard-dark.png) | ![Mobile](docs/screenshots/mobile-dashboard.png) |
| Dark mode | Mobile layout with a bottom tab bar |

All screenshots are generated from the running app by `npm run shots` (headless Chrome), so they never drift from the code.

## Stack

- **Next.js 15** (App Router, server components for auth gating, client components for the interactive screens)
- **React 19** + **TypeScript** (strict)
- **PostgreSQL** — a plain relational schema in [`db/schema.sql`](db/schema.sql), no ORM
- **REST API** through Next route handlers (`app/api/**`)
- **CSS** hand-written with design tokens (`app/globals.css`), no UI framework, no CSS-in-JS runtime
- **Fonts** self-hosted from npm (`@fontsource-variable/cairo`, `@fontsource/ibm-plex-sans-arabic`) so builds work offline

Zero paid services, zero billing, no external accounts required to run it.

## Run it locally

Requirements: Node.js 20+ (developed on 22). Nothing else.

```bash
npm install
npm run dev          # http://localhost:3000
```

That is the whole setup. If `DATABASE_URL` is not set, the app runs against **PGlite** — PostgreSQL 16 compiled to WebAssembly — persisted to `.data/pglite`. The schema is applied automatically on the first request, so there is no database to install, no Docker, no signup.

To fill the demo semester:

```bash
npm run db:seed      # creates demo@mudhakara.app with 5 courses, 4 exams, 8 assignments, ~40 sessions
```

or just open the app and press **«جرّب الحساب التجريبي»** — the same seed runs on demand.

Other useful commands:

```bash
npm run build && npm start   # production build
npm run typecheck            # tsc --noEmit
npm test                     # unit tests (hashing, schema, seeding)
npm run test:api             # end-to-end API tests against a running server
npm run db:reset             # drop everything and re-seed
```

> The embedded database is meant for development and for reviewers running the repo. Production should point `DATABASE_URL` at a real PostgreSQL server — same schema, same queries.

## Use a real PostgreSQL server

Any PostgreSQL 14+ works: a local install, Docker, Neon, Supabase, RDS, Fly Postgres.

```bash
# 1. a local server (or use docker compose up -d from this repo)
createdb mudhakara

# 2. point the app at it
export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/mudhakara"

# 3. apply the schema and the demo data
npm run db:setup
npm run db:seed

npm run dev
```

`DATABASE_URL` is the only switch: when it is set the app talks to that server through `pg`; when it is empty it uses PGlite. Both drivers are normalised in [`db/core.mjs`](db/core.mjs) behind one `{ query, exec }` interface, so the rest of the codebase does not know which one is running.

Environment variables (see [`.env.example`](.env.example)):

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | *(empty)* | PostgreSQL connection string. Empty = embedded PGlite. |
| `PGLITE_DIR` | `.data/pglite` | Where the embedded database is stored. |
| `PGPOOL_MAX` | `5` | Connection pool size for a real server. |

## Database schema

Six tables, all user-scoped, with foreign keys and `ON DELETE CASCADE` from `users`:

```mermaid
erDiagram
    users ||--o{ sessions : "has"
    users ||--o{ courses : "owns"
    users ||--o{ exams : "owns"
    users ||--o{ assignments : "owns"
    users ||--o{ study_sessions : "logs"
    courses ||--o{ exams : "schedules"
    courses ||--o{ assignments : "groups"
    courses ||--o{ study_sessions : "attributes"

    users {
        uuid id PK
        text name
        text email "unique, case-insensitive"
        text password_hash "scrypt$N$r$p$salt$hash"
        timestamptz created_at
    }
    sessions {
        uuid id PK
        uuid user_id FK
        text token_hash "sha256 of the cookie value"
        text user_agent
        timestamptz created_at
        timestamptz expires_at
    }
    courses {
        uuid id PK
        uuid user_id FK
        text name
        text code
        text instructor
        text color
        smallint credits
        text semester
        numeric target_hours
        boolean archived
    }
    exams {
        uuid id PK
        uuid user_id FK
        uuid course_id FK "nullable, SET NULL"
        text title
        timestamptz exam_at
        smallint duration_minutes
        text location
        smallint weight "percent of final grade"
        text notes
    }
    assignments {
        uuid id PK
        uuid user_id FK
        uuid course_id FK "nullable, SET NULL"
        text title
        text details
        timestamptz due_at
        text status "todo | doing | done"
        text priority "low | normal | high"
        timestamptz completed_at
    }
    study_sessions {
        uuid id PK
        uuid user_id FK
        uuid course_id FK "nullable, SET NULL"
        timestamptz studied_at
        integer minutes "1..1440"
        smallint focus "1..5"
        text notes
    }
```

Design decisions worth naming:

- **Deleting a course keeps its history.** `course_id` is `ON DELETE SET NULL`, so study sessions and exams survive and show up as "بدون مقرر" instead of vanishing with the course.
- **Emails are unique case-insensitively** through a unique index on `lower(email)`, without requiring the `citext` extension.
- **Status and priority are constrained in the database** (`CHECK` constraints), not only in the API.
- **`gen_random_uuid()`** from core PostgreSQL 13+ — no `pgcrypto` extension needed.
- The schema is idempotent (`CREATE TABLE IF NOT EXISTS`), so applying it on boot is safe.

## API

All endpoints return JSON. Authentication is the session cookie; every query is scoped to the signed-in user, so one account can never read another's rows (covered by a test).

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create an account and start a session |
| `POST` | `/api/auth/login` | Sign in |
| `POST` | `/api/auth/logout` | Destroy the session |
| `GET` | `/api/auth/me` | Current user, or `{ user: null }` |
| `POST` | `/api/auth/demo` | Ensure the demo semester exists and sign in |
| `GET` `POST` | `/api/courses` | List courses (with logged hours and open counts) / create |
| `GET` `PATCH` `DELETE` | `/api/courses/:id` | Read, update, delete a course |
| `GET` `POST` | `/api/exams` | List exams (`?upcoming=1`, `?courseId=`) / create |
| `PATCH` `DELETE` | `/api/exams/:id` | Update or delete an exam |
| `GET` `POST` | `/api/assignments` | List (`?status=open\|done\|todo\|doing`) / create |
| `PATCH` `DELETE` | `/api/assignments/:id` | Full update, or `{ "status": "done" }` for the board |
| `GET` `POST` | `/api/study-sessions` | List (`?limit=`, `?courseId=`) / log a session |
| `DELETE` | `/api/study-sessions/:id` | Delete a session |
| `GET` | `/api/dashboard` | Everything the dashboard needs in one round trip |

Example:

```bash
curl -c jar -X POST http://localhost:3000/api/auth/login \
  -H 'content-type: application/json' \
  -d '{"email":"demo@mudhakara.app","password":"Demo1234!"}'

curl -b jar http://localhost:3000/api/dashboard | jq '.stats, .nextExam.title'
```

Errors are consistent:

```json
{ "error": { "message": "تحقّق من الحقول المميّزة.", "fields": { "name": "اسم المقرر مطلوب." } } }
```

with `401` for a missing session, `403` for a cross-origin write, `404` for another user's row, `409` for a duplicate email, `422` for validation and `429` for rate limiting.

## Project structure

```
app/
  layout.tsx            root layout: RTL, Arabic fonts, theme bootstrap
  page.tsx              landing page
  login/ register/      auth screens
  (app)/                authenticated shell (server-side session gate)
    dashboard/ courses/ exams/ assignments/ sessions/
  api/                  REST route handlers
components/             shell, modal, countdown, toasts, charts, form fields
lib/
  db.ts                 server-only connection + schema bootstrapping
  repo.ts               every SQL query in the app
  auth.ts               sessions, cookies, password hashing
  validation.ts         input validation with Arabic field errors
  http.ts               JSON responses, error mapping, origin check
  rate-limit.ts         in-memory limiter for auth endpoints
  api.ts format.ts      browser API client + Arabic date/number formatting
db/
  schema.sql            the whole schema, idempotent
  core.mjs              pg/PGlite connection, schema runner, demo seeder
scripts/                db setup/seed/reset, screenshot generator
tests/                  unit tests + end-to-end API tests
```

The UI never talks to the database: pages call `lib/api.ts`, which hits `/api/**`, which validates the session and calls `lib/repo.ts`. The only exception is the server-side auth gate in `app/(app)/layout.tsx`, which reads the session to redirect unauthenticated visitors before any HTML is sent.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Unit tests: password hashing, token hashing, schema idempotency, seed idempotency, `ON DELETE SET NULL` behaviour |
| `npm run test:api` | End-to-end API tests (needs a running server; `BASE_URL` overrides the target) |
| `npm run db:setup` | Apply the schema |
| `npm run db:seed` | Insert the demo semester (no-op if data exists) |
| `npm run db:reset` | Drop everything, re-apply, re-seed |
| `npm run shots` | Regenerate `docs/screenshots` with headless Chrome |

## Tests

```bash
npm test          # 3 unit tests, ~4s, no server needed
npm run build && npm start &
npm run test:api  # 6 end-to-end tests: auth, validation, ownership, CRUD, dashboard
```

The API tests cover the paths that actually break things: duplicate registration, weak passwords, unauthenticated access, one user trying to delete another user's course, the board's status-only `PATCH`, and the demo account producing a populated dashboard.

## Security notes

- Passwords: `scrypt` (N=16384, r=8, p=1) with a 16-byte random salt per user, compared in constant time.
- Sessions: 32 random bytes, stored as SHA-256 hashes; the cookie is `httpOnly`, `SameSite=Lax`, and `Secure` whenever the request arrives over HTTPS.
- Every query filters by `user_id` from the session, never from the request body.
- Writes require `content-type: application/json` and reject a mismatched `Origin` (CSRF hardening for cookie auth).
- Auth endpoints are rate limited per IP (and per email for login). The limiter is in-memory, which is fine for a single instance and would move to Redis for a cluster.
- Validation happens server-side; the client mirrors the messages but is never trusted.

## Deploying

The app needs a Node host and a PostgreSQL database. Both have free tiers that require **your own** account, so this repository ships with a local-first setup and these steps for when you are ready:

**1. Database (Neon, free tier)**

1. Create a project at `neon.tech` and copy the connection string (`postgresql://…?sslmode=require`).
2. Locally: `DATABASE_URL="<that string>" npm run db:setup && npm run db:seed` to create the tables and the demo semester.

**2. App (Vercel, free tier)**

1. Push this repository to GitHub, then import it at `vercel.com/new`.
2. Add the environment variable `DATABASE_URL` with the same connection string.
3. Deploy. The build runs `next build`; no other configuration is needed.

Any other Node host works the same way (`npm run build && npm start` behind a reverse proxy). If you would rather keep PostgreSQL on the same machine, `docker compose up -d` starts one with the right database name, and `.env` only needs `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/mudhakara`.

Before a public deployment, delete or protect the demo endpoint if you do not want visitors creating the demo account, and set a strong password on the seeded account.

## Design notes

- **Arabic first.** `dir="rtl"` on `<html>`, logical CSS properties (`margin-inline`, `inset-inline`, `border-inline`) throughout, Arabic-Indic month names with Latin digits (`ar-EG-u-nu-latn`) because they read better in tables and countdowns.
- **Two fonts, two jobs.** Cairo for headings and numbers, IBM Plex Sans Arabic for body text.
- **Tokens, not one-off values.** Colour, radius, shadow and spacing live in `:root` in `app/globals.css`; dark mode redefines the same tokens, including a separate deep brand gradient so white text keeps its contrast on the countdown card.
- **Mobile is the second screen, not an afterthought.** Under 960px the sidebar becomes a bottom tab bar, the board stacks, and the session form stops sticking.
- **Motion with restraint.** Short fades and a 0.7s progress-ring transition; everything collapses under `prefers-reduced-motion`.
- **Accessibility.** Real `<label>`s, `aria-invalid` and `role="alert"` on errors, `aria-current` on navigation, visible focus rings, keyboard-reachable alternatives to drag-and-drop (the card menu and the edit form's status field), and 44px touch targets on mobile.

## What I would add next

- Recurring study goals per week with a target-hours ring on the dashboard.
- A calendar view that merges exams, deadlines and sessions.
- Email or push reminders the day before an exam (needs a provider account, so it is deliberately out of scope here).
- Sharing a semester with a classmate (read-only link).
- Moving the rate limiter and sessions cache to Redis for multi-instance deployments.

## License

MIT — see [LICENSE](LICENSE).
