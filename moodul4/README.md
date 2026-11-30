# Moodul 4 — Back-end (variant B: custom back-end)

Nautiluse veebilehe server: avalikud lehed andmebaasist, töötav kontakti- ja registreerimisvorm,
admin (sisselogimine + ekspeditsioonide lisamine/muutmine/kustutamine), REST API, testid, Docker ja CI.

## 1. Tehnoloogia valik ja põhjendus

**Valik: Node.js 24 LTS + Express 5 + SQLite (Node sisseehitatud `node:sqlite`) + EJS mallid.**

**Eelised**
- **Üks keel kogu projektis.** Front-end (moodul 3) on JavaScript; server on samuti JavaScript. Sama HTML-mallide fail
  (`templates.js`) renderdab ekspeditsioonikaarte nii Vite build'is, brauseris kui ka serveris — kujundus on garanteeritult sama.
- **Lihtne paigaldus.** SQLite on üks fail, eraldi andmebaasiserverit (MySQL, Postgres) pole vaja. Node 24-s on SQLite
  sisse ehitatud, seega pole vaja kompileeritavaid lisamooduleid — töötab ühtemoodi Macis, Windowsis ja Linuxis.
- **Express** on kõige levinum Node'i veebiraamistik: palju dokumentatsiooni ja valmis turvamooduleid (Helmet, rate-limit, multer).
- **EJS** on tavaline HTML + väikesed `<%= %>` sisestused — III mooduli HTML-i sai peaaegu muutmata vaadeteks tõlgendada.
- Väike ja kiire: kogu server käivitub alla sekundi, testid jooksevad ~1,5 s.

**Miinused**
- SQLite sobib väikesele ja keskmisele liiklusele; väga paljude samaaegsete kirjutajate korral oleks parem PostgreSQL.
  (Andmekiht on eraldi failis `services/expeditions.js`, seega andmebaasi vahetus puudutaks peamiselt seda faili.)
- Express on minimalistlik — struktuur (kaustad, valideerimine, CSRF) tuli ise üles ehitada, raamistik ei sunni seda peale
  nagu Laravel või Django.
- `node:sqlite` on Node 24-s veel „aktiivse arenduse” staatuses (stabiilsusaste 1.1). Hoiatus on käivitusskriptides peidetud.

## 2. Vajalik tarkvara

| Tarkvara | Versioon | Milleks |
|---|---|---|
| **Node.js** | 24 LTS (min 22.13) | server, npm, SQLite | 
| npm | tuleb Node'iga | sõltuvused |
| Git | ükskõik milline | versioonihaldus |
| Docker Desktop | valikuline | konteineris käivitamine |

Node.js: <https://nodejs.org> → LTS paigaldaja. Kontroll: `node -v` peab näitama `v24…` (või vähemalt `v22.13`).

## 3. Paigaldusjuhend

```bash
cd moodul4
npm install                 # paigaldab sõltuvused (node_modules)
cp .env.example .env        # Windows: copy .env.example .env
```

Ava `.env` ja täida:
- `SESSION_SECRET` — genereeri: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- `ADMIN_PASSWORD` — vähemalt 10 märki (admini e-post on `ADMIN_EMAIL`)

```bash
npm run setup               # loob andmebaasi (migratsioonid) + algandmed ja admini
npm start                   # http://localhost:3000   admin: http://localhost:3000/admin
```

Arenduses: `npm run dev` (taaskäivitub failimuudatusel). Testid: `npm test`.

**Dockeriga:** täida `.env` (nagu ülal) ja käivita `docker compose up --build` → <http://localhost:3000>.
Andmebaas ja üleslaaditud pildid jäävad Dockeri köidetesse alles.

**Front-endi muutmisel** (moodul 3): `npm run sync-assets` — ehitab mooduli 3 ja kopeerib CSS/JS/pildid/mallid siia.

## 4. Kaustade struktuur

```
moodul4/
├─ src/
│  ├─ server.js            käivitus (port)
│  ├─ app.js               Expressi rakendus: Helmet/CSP, sessioonid, CSRF, marsruudid
│  ├─ config.js            seaded .env failist (saladused ainult seal)
│  ├─ validation.js        zod skeemid (kõik vormid) + eestikeelsed veateated
│  ├─ db/                  ühendus, migrate.js, seed.js, dump.js
│  ├─ migrations/          001_init.sql — andmebaasi struktuur
│  ├─ middleware/          security.js — sessioonipood, CSRF, login, rollid, rate-limit
│  ├─ services/            expeditions.js (päringud), images.js (sharp), mailer.js (nodemailer)
│  ├─ routes/              public.js, admin.js, api.js
│  ├─ shared/              templates.js + data.js (samad mis moodulis 3), assets.json
│  └─ views/               EJS vaated (avalikud + admin/)
├─ public/                 mooduli 3 build: CSS, JS, fondid, pildid; admin/ (Pico.css)
├─ database/dump.sql       andmebaasi dump (struktuur + andmed)
├─ test/app.test.js        10 integratsioonitesti
├─ Dockerfile, docker-compose.yml
└─ .env.example            näidis — päris .env ei ole Gitis
```

## 5. Andmebaas

Struktuur on migratsioonina failis [`src/migrations/001_init.sql`](src/migrations/001_init.sql); dump koos andmetega on
[`database/dump.sql`](database/dump.sql) (uus dump: `npm run dump`).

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
  expeditions ||--o{ expedition_images : "pildid"
  expeditions ||--o{ registrations : "broneeringud"
```

Ekspeditsiooni nõutud väljad: **nimi** (`name`), **kirjeldus** (`description`), **pildid** (`expedition_images`),
**asukoht** (`place` + `region`), **sügavus** (`depth_m`), **kestus** (`duration_days`), **hind** (`price_eur`), **kuupäev** (`start_date`).
Andmebaasi tasemel kontrollid (`CHECK`) lisaks serveri valideerimisele: sügavus 1–11 000, kestus 1–30, hind ≥ 0 jne.

## 6. Turvalisus (kohustuslikud nõuded)

| Nõue | Kuidas tehtud | Kus |
|---|---|---|
| Paroolid räsitud | **bcrypt**, cost 12; sisselogimisel võrdlus räsiga ka tundmatu e-posti korral (ajastusrünnaku vastu) | `db/seed.js`, `routes/admin.js` |
| Parameetritega päringud | Kõik päringud `prepare()` + `?`/`:nimi` parameetrid; dünaamiline `WHERE`/`ORDER BY` ainult valgest nimekirjast; `LIKE` erimärgid escape'itud | `services/expeditions.js` |
| Serveripoolne valideerimine | **zod** skeemid kõigil vormidel (kontakt, registreerimine, login, ekspeditsioon); vigade korral 422 + väljade teated, sisestatu jääb alles | `validation.js` |
| CSRF-kaitse | Sessioonipõhine juhuslik token (32 baiti) igas POST-vormis, võrdlus `timingSafeEqual`; failidega vormidel kontroll pärast multer'it | `middleware/security.js` |
| Saladused `.env`-is | `SESSION_SECRET`, admini parool, SMTP — ainult `.env` failis, mis on `.gitignore`-s; `.env.example` näidisena | `config.js` |

Lisaks: Helmet (CSP `default-src 'self'`, ei mingit inline JS-i), `httpOnly` + `sameSite=lax` küpsised, sessiooni ID uuendamine
sisselogimisel, sisselogimise ja vormide päringupiirang (rate limit), meepott (honeypot) spämmi vastu, IP salvestatakse ainult
HMAC-räsina, faili üleslaadimisel tüübi ja suuruse kontroll ning sharp'iga ümberkodeerimine (EXIF eemaldatakse), rollid
(admin võib kustutada, toimetaja ainult lisada/muuta), EJS escape'ib kogu väljundi.

## 7. Funktsioonid

- **Avalikud lehed** (III mooduli vaated EJS-ina): avaleht (uusimad, ajakava, slaider andmebaasist), ekspeditsioonid
  (otsing, filtrid, sorteerimine ja **leheküljed** serveris), detailleht, kontakt, registreerimine.
- **Kontaktivorm töötab päriselt:** salvestub andmebaasi (admin → Sõnumid) ja saadab e-kirja, kui SMTP on `.env`-is seadistatud.
- **Registreerimine:** broneerib kohad tehinguna (topeltbroneering võimatu), annetus (ka igakuine), kinnituskiri e-postiga.
- **Admin** (`/admin`): sisselogimine, ekspeditsioonide tabel, lisamine/muutmine/kustutamine, **mitme pildi üleslaadimine**
  (server teeb igast pildist 4 suurust WebP + AVIF), sõnumid, registreerimised ja annetuste kokkuvõte.
- **REST API:** `GET /api/expeditions?q=&region=&depth=&duration=&sort=&page=&pageSize=` ja `GET /api/expeditions/:slug` (JSON).

## 8. Testid, CI ja Docker (boonused)

- `npm test` — 10 integratsioonitesti (node:test + supertest): lehed, turvapäised, filtrid, API, SQL-süst, CSRF,
  valideerimine, kohtade broneerimine, login + bcrypt, CRUD koos pildi üleslaadimisega, rollid.
- GitHub Actions: `.github/workflows/backend-ci.yml` käivitab testid igal push'il; `pages.yml` paneb mooduli 3 GitHub Pagesisse.
- Docker: `Dockerfile` + `docker-compose.yml`.

## 9. Versioonihaldus

Kood on Gitis (vt `git-link.txt`). Töövoog: iga osa tehti eraldi **feature-harus** (`feature/brand-logo`, `feature/images`,
`feature/frontend`, `feature/figma-plugin`, `feature/backend-setup`, `feature/admin-auth`, `feature/expedition-crud`,
`feature/public-pages`, `feature/tests-and-deploy`) ja liideti `main`-i (`git merge --no-ff`). Commit'i sõnumid on käskivas
kõneviisis (inglise keeles, nagu tavaks): „Add …”, „Fix …”. Ajalugu: `git log --oneline --graph`.
