# Module 4 — Back-end (variant B: custom back-end)

The Nautilus website server: public pages from the database, working contact and booking forms, an admin (login +
add / edit / delete expeditions), a REST API, tests, Docker and CI.

## 1. Technology choice and reasoning

**Choice: Node.js 24 LTS + Express 5 + SQLite (Node's built-in `node:sqlite`) + EJS templates.**

**Advantages**
- **One language for the whole project.** The front-end (module 3) is JavaScript, so is the server. The same
  template file (`templates.js`) renders the expedition cards in the Vite build, in the browser and on the server —
  the markup is guaranteed to be identical.
- **Simple install.** SQLite is a single file; no separate database server (MySQL, Postgres). It is built into Node
  24, so there are no native add-ons to compile — it works the same on macOS, Windows and Linux.
- **Express** is the most widely used Node web framework: lots of documentation and ready security middleware
  (Helmet, rate-limit, multer).
- **EJS** is plain HTML with small `<%= %>` inserts — the module 3 HTML became views almost unchanged.
- Small and fast: the server starts in under a second, the tests run in ~1.5 s.

**Disadvantages**
- SQLite suits small and medium traffic; with many simultaneous writers PostgreSQL would be better. (The data layer
  lives in `services/expeditions.js`, so switching databases would mostly touch that one file.)
- Express is minimal — the structure (folders, validation, CSRF) had to be built by hand; the framework does not
  enforce it like Laravel or Django.
- `node:sqlite` is still "active development" in Node 24 (stability 1.1). The warning is hidden in the npm scripts.

## 2. Required software

| Software | Version | Used for |
|---|---|---|
| **Node.js** | 24 LTS (min 22.13) | server, npm, SQLite |
| npm | comes with Node | dependencies |
| Git | any | version control |
| Docker Desktop | optional | running in a container |

Node.js: <https://nodejs.org> → LTS installer. Check: `node -v` must print `v24…` (or at least `v22.13`).

## 3. Installation

```bash
cd moodul4
npm install                 # installs the dependencies (node_modules)
cp .env.example .env        # Windows: copy .env.example .env
```

Open `.env` and fill in:
- `SESSION_SECRET` — generate one: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- `ADMIN_PASSWORD` — at least 10 characters (the admin e-mail is `ADMIN_EMAIL`)

```bash
npm run setup               # creates the database (migrations) + seed data and the admin user
npm start                   # http://localhost:3000   admin: http://localhost:3000/admin
```

Development: `npm run dev` (restarts on file changes). Tests: `npm test`. Start again from a clean database:
`npm run reset`.

**With Docker:** fill in `.env` (as above) and run `docker compose up --build` → <http://localhost:3000>.
The database and uploaded images live in Docker volumes.

**After changing the front-end** (module 3): `npm run sync-assets` — builds module 3 and copies CSS/JS/images/
templates here.

## 4. Folder structure

```
moodul4/
├─ src/
│  ├─ server.js            start-up (port)
│  ├─ app.js               the Express app: Helmet/CSP, sessions, CSRF, routes
│  ├─ config.js            settings from .env (secrets live only there)
│  ├─ validation.js        zod schemas for every form + error messages
│  ├─ db/                  connection, migrate.js, seed.js, dump.js
│  ├─ migrations/          001_init.sql (structure), 002_english_regions.sql (English region keys)
│  ├─ middleware/          security.js — session store, CSRF, login, roles, rate limits
│  ├─ services/            expeditions.js (queries), images.js (sharp), mailer.js (nodemailer)
│  ├─ routes/              public.js, admin.js, api.js
│  ├─ shared/              templates.js + data.js (the same as in module 3), assets.json
│  └─ views/               EJS views (public + admin/)
├─ public/                 module 3 build: CSS, JS, fonts, images; admin/ (Pico.css)
├─ database/dump.sql       database dump (structure + data)
├─ test/app.test.js        10 integration tests
├─ Dockerfile, docker-compose.yml
└─ .env.example            example — the real .env is not in Git
```

## 5. Database

The structure is in migrations: [`src/migrations/001_init.sql`](src/migrations/001_init.sql) and
[`002_english_regions.sql`](src/migrations/002_english_regions.sql) (rebuilds the table so the region check uses
the English keys baltic / arctic / atlantic / pacific / mediterranean and maps old rows). A dump with data is in
[`database/dump.sql`](database/dump.sql) (new dump: `npm run dump`).

```mermaid
erDiagram
  users {
    int id PK
    text email UK
    text name
    text password_hash
    text role
  }
  expeditions {
    int id PK
    text slug UK
    text name
    text description
    text region
    text place
    int depth_m
    int duration_days
    int price_eur
    text start_date
    int seats
    int seats_left
  }
  expedition_images {
    int id PK
    int expedition_id FK
    text base_name
    text source
    int position
  }
  registrations {
    int id PK
    int expedition_id FK
    text mode
    text first_name
    text email
    int people
    int donation_eur
    int total_eur
  }
  contact_messages {
    int id PK
    text name
    text email
    text topic
    text message
    int email_sent
  }
  events {
    int id PK
    text date
    text title
    text status
  }
  sessions {
    text sid PK
    text sess
    int expires
  }
  expeditions ||--o{ expedition_images : "images"
  expeditions ||--o{ registrations : "bookings"
```

Required expedition fields: **name** (`name`), **description** (`description`), **images** (`expedition_images`),
**location** (`place` + `region`), **depth** (`depth_m`), **duration** (`duration_days`), **price** (`price_eur`),
**date** (`start_date`). Database `CHECK` constraints on top of server validation: depth 1–11,000, duration 1–30,
price ≥ 0, etc.

## 6. Security (required)

| Requirement | How | Where |
|---|---|---|
| Hashed passwords | **bcrypt**, cost 12; at login the hash is compared even for an unknown e-mail (against timing attacks) | `db/seed.js`, `routes/admin.js` |
| Parameterised queries | Every query is `prepare()` + `?`/`:name` parameters; dynamic `WHERE`/`ORDER BY` only from a whitelist; `LIKE` wildcards escaped | `services/expeditions.js` |
| Server-side validation | **zod** schemas on every form (contact, booking, login, expedition); on errors 422 + messages per field, input is kept | `validation.js` |
| CSRF protection | Random per-session token (32 bytes) in every POST form, compared with `timingSafeEqual`; for file forms checked after multer | `middleware/security.js` |
| Secrets in `.env` | `SESSION_SECRET`, admin password, SMTP — only in `.env`, which is in `.gitignore`; `.env.example` as a template | `config.js` |

Also: Helmet (CSP `default-src 'self'`, no inline JS), `httpOnly` + `sameSite=lax` cookies, session ID regenerated
on login, rate limits on login and forms, a honeypot against spam, IP stored only as an HMAC hash, upload type and
size checks with re-encoding through sharp (EXIF removed), roles (admin may delete, editor may only add/edit), EJS
escapes all output.

## 7. Features

- **Public pages** (the module 3 views as EJS): home (latest, station log, reel from the database), expeditions
  (search, filters, sort and **pagination** on the server), detail page, contact, booking. Old `.html` and Estonian
  URLs redirect (301) to the new ones.
- **The contact form really works:** saved to the database (admin → Messages) and sent by e-mail when SMTP is set
  in `.env`.
- **Booking:** reserves seats in a transaction (no double booking), donation (also monthly), confirmation e-mail.
- **Admin** (`/admin`): login, expeditions table, add / edit / delete, **multiple image upload** (the server makes 4
  sizes × WebP + AVIF of each image), messages, bookings and a donation summary.
- **REST API:** `GET /api/expeditions?q=&region=&depth=&duration=&sort=&page=&pageSize=` and
  `GET /api/expeditions/:slug` (JSON).

## 8. Tests, CI and Docker (bonus)

- `npm test` — 10 integration tests (node:test + supertest): pages, security headers, filters, API, SQL injection,
  CSRF, validation, seat booking, login + bcrypt, CRUD with image upload, roles.
- GitHub Actions: `.github/workflows/backend-ci.yml` runs the tests on every push; `pages.yml` publishes module 3 to
  GitHub Pages.
- Docker: `Dockerfile` + `docker-compose.yml`.

## 9. Version control

The code is in Git (see `git-link.txt`). Workflow: every part was built on its own **feature branch**
(`feature/brand-logo`, `feature/images`, `feature/frontend`, `feature/figma-plugin`, `feature/backend-setup`,
`feature/admin-auth`, `feature/expedition-crud`, `feature/public-pages`, `feature/tests-and-deploy`, `redesign/v2`,
`redesign/figma`) and merged into `main` with `git merge --no-ff`. Commit messages are imperative: "Add …",
"Fix …". History: `git log --oneline --graph`.
