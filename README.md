# Nautilus — deep-sea research station · Multimedia exam

**Author:** Karl Kundla · **Exam code:** 8F3E5A · **Variant 3:** deep-sea research station (shipwreck mapping)
**Brand:** Nautilus · **Mascot:** jellyfish · **Logo:** lettermark · **Client colour:** plum-lilac
**Live site:** <https://t0caz.github.io/KarlkundlaEksam/> · **Code:** <https://github.com/T0caz/KarlkundlaEksam>

Nautilus is a deep-sea research station that maps shipwrecks with sonar and robots, publishes every scan for free,
and takes curious people down in a research submersible — from a 17th-century galleon in the Baltic to the
hydrothermal vents of the Pacific. Every expedition funds open ocean science.

The website is built as the station's **instrument log**: a live WebGL ocean of drifting plankton currents behind
every page (move the pointer = diver's lamp, click = sonar ping, scroll = descent), point-cloud scans instead of
photos, numbered sections, catalogue numbers, a live station clock and a countdown to the next descent.

## Modules

| Module | Folder | Contents | Guide |
|---|---|---|---|
| 1. Web design | `moodul1/` | Figma file `Nautilus-design.fig` + the plugin that builds it, PNG renders, logo set, fonts | [moodul1/README.md](moodul1/README.md) |
| 2. AI images | `moodul2/` | 22 images (PNG original + WebP/AVIF), `promptid.md` | [moodul2/promptid.md](moodul2/promptid.md) |
| 3. Front-end | `moodul3/` | Vite + HTML/CSS/JS, 5 pages, live WebGL background, Lighthouse 95–100 | [moodul3/README.md](moodul3/README.md) |
| 4. Back-end | `moodul4/` | Node.js + Express + SQLite, admin CRUD, API, tests, Docker | [moodul4/README.md](moodul4/README.md) |
| Requirements | `REQUIREMENTS.md` | Every requirement of the exam brief → where it is met | [REQUIREMENTS.md](REQUIREMENTS.md) |
| Tools | `tools/` | logo, image and Figma-plugin generators, packing | — |

## Quick start

Needs **Node.js 24 LTS** (<https://nodejs.org>).

```bash
# Front-end (module 3)
cd moodul3 && npm install && npm run dev          # http://localhost:5173

# Back-end (module 4)
cd moodul4 && npm install && cp .env.example .env # fill in .env (SESSION_SECRET, ADMIN_PASSWORD)
npm run setup && npm start                        # http://localhost:3000  (admin: /admin)
```

## Packing the final hand-in

```bash
bash tools/pack.sh
```

Creates `valjund/`: `moodul1.zip`, `moodul2.zip`, `moodul3.zip`, `moodul4.zip` and `KarlkundlaEksam.zip` with all of
them (without `node_modules`, `dist`, `.env` and the database file).

## Transparency

AI (Claude, Anthropic) was used for this work: code, image generators, the Figma plugin and texts. The AI images are
documented in `moodul2/promptid.md` and credited in the site footer. Git commits carry a `Co-Authored-By: Claude` line.
Under the exam rules **the logo must be your own** — see the note in `moodul1/README.md`.

Defence preparation: [DEFENCE.md](DEFENCE.md).
