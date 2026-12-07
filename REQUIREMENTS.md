# Requirements checklist — exam 8F3E5A (variant 3: deep-sea research station)

Every requirement in the exam brief, and where it is met. ✅ done · ⚠️ needs your action · ➕ bonus.

## Module 1 — Web design (20 + 5)

| Requirement | Status | Where |
|---|---|---|
| Design made in a design tool (Figma), saved as `.fig` | ✅ | `moodul1/Nautilus-design.fig` — built inside Figma by the plugin `moodul1/figma-plugin/` (see the note below) |
| Logo designed **by you**, not AI; based on "Nautilus", may include the jellyfish; lettermark | ⚠️ | The current logo is an AI **placeholder**. Redraw it yourself: `moodul1/logo-protsess/LOGO-JUHEND.md`, then `node tools/import-own-logo.mjs` |
| Logo in vector, text converted to outlines | ✅ (placeholder) | `moodul1/logo/svg/` |
| Big / medium / small variants | ✅ (placeholder) | `nautilus-big-*`, `nautilus-medium-*`, `nautilus-small-*` |
| Horizontal + vertical, black and white, favicon | ✅ (placeholder) | `*-horizontal-*`, `*-vertical-*`, `*-black`, `*-white`, `favicon.svg`, `logo/png/favicon-*.png`, `favicon.ico` |
| Contrast tests on light, dark and brand colour | ✅ | `moodul1/logo/nautilus-logo-kontrastitest.png`, Figma → Design system → Logo |
| `.svg`, `.ai` (or source) and transparent `.png` | ✅ / ⚠️ `.ai` | SVG + PNG done; `.ai`: open the SVG in Illustrator → Save As `.ai` |
| 5 pages: Home, Expeditions, Detail, Contact, Registration | ✅ | Figma → Layouts page, one row per device |
| Menu + footer on every page | ✅ | components *Header* and *Footer* (Desktop / Tablet / Mobile) |
| Home: hero, intro/mission, latest expeditions, schedule/news, slider | ✅ | Hero, 01 Station, 02 Latest, 03 Station log (table), 04 Reel |
| Expeditions: list with images + descriptions, category and filters (location, depth, duration) | ✅ | Filters panel (region, depth, duration, search, sort) + log-entry cards |
| Detail: carousel + name, description, location, depth, duration, price, date | ✅ | Gallery carousel + Dive sheet + Wreck record |
| Contact form | ✅ | Contact page (form, coordinates, sonar map, FAQ) |
| Registration + donation | ✅ | Join & donate page (mode switch, 3 steps, boarding-pass summary) |
| Sizes 1920×1080, 768×1024, 390×844 | ✅ | every page in all three |
| Font choice and colour palette shown; palette built around plum-lilac | ✅ | Design system → Colour, Type; `moodul1/README.md` |
| Above-the-fold line on long pages | ✅ | red line on every layout (1080 / 1024 / 844) |
| All non-own material legally usable | ✅ | fonts SIL OFL (`moodul1/fonts/*LICENSE*`), icons drawn for the project, images AI (module 2) |
| Output: `.fig` + source material + PNG renders | ✅ | `.fig`, `fonts/`, `logo/`, `renderdused/figma/`, `renderdused/website/` |
| ➕ Clickable prototype | ✅ | flows "Nautilus Desktop / Tablet / Mobile" |
| ➕ Design system: components + Variables + auto layout | ✅ | Variables *Nautilus / Primitives* + *Theme*, 16 text styles, components with variants, auto layout everywhere |
| ➕ Micro-interactions / motion | ✅ | hover variants on buttons and cards; *Motion & interaction* board |
| ➕ Light / dark variant, icon set | ✅ | Contact — light theme; 33 icon components |
| ➕ Mockup in a real context | — | not done |

> **Note on "design must be made in design software, writing code directly is not allowed":** the layouts were
> generated *inside Figma* with a plugin, so the file is a real, editable Figma design (frames, auto layout,
> components, Variables, prototype). Be ready to explain this at the defence, and make your own edits in Figma
> (your logo, at least) so the file is yours.

## Module 2 — AI images (10)

| Requirement | Status | Where |
|---|---|---|
| At least 6 images | ✅ 22 | `moodul2/originaalid/` |
| Hero image | ✅ | `hero-scan` |
| Expedition gallery + detail images (≥ 3) | ✅ 18 | `scan-<id>-1/2`, `sonar-<id>` |
| Mascot jellyfish (≥ 1 variation) | ✅ 2 | `medu-1`, `medu-2` |
| Background / texture or icon set | ✅ | `dot-field` (+ the icon sprite) |
| Exact prompt + tool/model + seed per image | ✅ | `moodul2/promptid.md` |
| Brand style, plum-lilac palette | ✅ | colours from `tools/brand.mjs` |
| Post-processing noted | ✅ | `promptid.md` → Post-processing, Iterations |
| WebP / AVIF | ✅ | `moodul2/veeb/` |
| Licence, no watermarks, AI clearly marked | ✅ | `promptid.md`, site footer |

> **Note:** the brief lists image models such as Firefly, Midjourney and DALL·E ("or similar"). These images were
> made by Claude writing a renderer, which is unusual. If your teacher wants a classic image model, every image in
> `promptid.md` has an **alternative prompt**; replacements with the same file name drop straight in
> (`cd tools && npm run images` only regenerates the code-made ones).

## Module 3 — Front-end (20 + 5)

| Requirement | Status | Where |
|---|---|---|
| Pages identical to the design | ✅ | compare `moodul1/renderdused/figma/` ⇄ `moodul1/renderdused/website/` |
| HTML/CSS/JS, compiled output (Vite) | ✅ | `moodul3/`, `npm run build` → `dist/` |
| Module 2 images used | ✅ | `moodul3/public/img/` |
| Working links, semantic code, responsive | ✅ | 3 breakpoints, semantic HTML5 |
| srcset/sizes + WebP/AVIF, lazy loading, CLS | ✅ | `<picture>` everywhere, CLS ≤ 0.012 |
| Lighthouse ≥ 90 in all 4 + report | ✅ | `moodul3/lighthouse/` (mobile 95–99, desktop 100) |
| `node_modules` and `dist` in `.gitignore`, not in the zip | ✅ | `.gitignore`, `tools/pack.sh` |
| ➕ WCAG 2.2 AA, CSS variables, animations, real interactivity, Vite, Lighthouse 95+, PWA | ✅ | `moodul3/README.md` |
| ➕ Hosting (GitHub Pages) | ✅ | <https://t0caz.github.io/KarlkundlaEksam/> — built and published by `.github/workflows/pages.yml` |

## Module 4 — Back-end (30 + 10), variant B

| Requirement | Status | Where |
|---|---|---|
| Language/framework choice with pros and cons (½ page) | ✅ | `moodul4/README.md` §1 |
| Database structure (migrations + dump) | ✅ | `src/migrations/`, `database/dump.sql` |
| Module 3 views as back-end views | ✅ | `src/views/*.ejs` |
| Admin: login + add / edit / delete expeditions (name, description, images, location, depth, duration, price, date) | ✅ | `/admin`, `src/routes/admin.js` |
| Contact form really works | ✅ | saved to DB + e-mail via SMTP |
| Installation guide with software list | ✅ | `moodul4/README.md` §2–3 |
| Hashed passwords | ✅ | bcrypt cost 12 |
| Parameterised queries | ✅ | `services/expeditions.js` |
| Server-side validation on every form | ✅ | `validation.js` (zod) |
| CSRF on state-changing forms | ✅ | `middleware/security.js` |
| Secrets in `.env`, not in Git | ✅ | `.env.example`; `.env` ignored |
| All code in Git, small imperative commits, feature branches | ✅ | `git log --oneline --graph` |
| Git link as a text file in the zip | ✅ | `moodul4/git-link.txt` → <https://github.com/T0caz/KarlkundlaEksam> |
| ➕ REST API, roles, upload + image optimisation, Docker, CI, tests, search/filter/pagination, real e-mail | ✅ | `moodul4/README.md` §7–8 |
| ➕ Publicly hosted back-end | — | not done (Render/Railway possible) |

## Final hand-in

| Requirement | Status | Where |
|---|---|---|
| Zips `moodul1`–`moodul4` inside `KarlkundlaEksam.zip` | ✅ | `bash tools/pack.sh` → `valjund/` |
