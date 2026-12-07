# Defence cheat sheet

At the defence you walk through the modules and answer questions. Here are the key points for each module and the
likely questions. **Read this and try everything yourself before the defence** — you have to be able to explain your
choices.

## Before the defence (checklist)

- [ ] Node.js 24 is installed (`node -v`)
- [ ] `moodul1/Nautilus-design.fig` opens in Figma; PNG renders are in `moodul1/renderdused/figma/`
- [ ] Logo redrawn by you (exam rule!) and the files replaced (`node tools/import-own-logo.mjs`)
- [ ] `moodul3`: `npm install && npm run dev` works
- [ ] `moodul4`: `.env` filled in, `npm run setup && npm start` works, admin login works
- [ ] GitHub link added to `moodul4/git-link.txt`, GitHub Pages works
- [ ] `bash tools/pack.sh` → `valjund/KarlkundlaEksam.zip` uploaded

## Demo order (about 10 minutes)

1. **Figma** (module 1): design system (colours = Variables, text styles, components with hover variants, motion
   notes) → desktop / tablet / mobile layouts with the above-the-fold line → ▶ Present: clickable prototype → light
   theme (Contact, recoloured with the light tokens — Figma's free plan allows one Variables mode).
2. **Images** (module 2): `promptid.md` — tool, prompt, seed, iterations, post-processing, WebP/AVIF sizes.
3. **Website** (module 3): `npm run dev` → move the pointer (lamp), click (sonar ping), scroll (depth readout and
   scale), filters, reel, gallery, form validation, mobile view (DevTools). Show the Lighthouse report.
4. **Server** (module 4): `npm start` → send the contact form → admin → Messages → add an expedition with an image →
   show it on the public site → edit → delete. Show `npm test` (10 green tests) and `git log --oneline --graph`.

## Likely questions

**Why does the site look like this?** Ocean and dive sites all look alike (turquoise photo, gradient, rounded cards).
Nautilus is a research station, so the site is its instrument log: data, catalogue numbers, scans and hairline rules.
The live background was inspired by the interactive particle field on aiken.ee, but drawn as plankton currents
with a sonar ping, so it belongs to this theme.

**How does the background work?** `moodul3/src/js/ocean.js` — WebGL. ~44,000 points are placed along three cubic
Bézier curves; the vertex shader moves them over time (sway), pushes them away from the pointer and lights them when
the sonar ring passes. One draw call, additive blending. It starts only after the page has loaded (idle callback),
pauses when the tab is hidden, and `prefers-reduced-motion` gets a single still frame. Without WebGL the CSS
gradient fallback stays.

**Doesn't it slow the page down?** No — Lighthouse mobile 95+ / desktop 100. The script is loaded after `load`, the
canvas is fixed and drawn on the GPU, there is no background image to download.

**Why these colours?** The client wanted plum-lilac (`#A066C4`). Ink is the violet-black of deep water, bone is a
warm paper white for reading, and signal orange (ROVs, life jackets) is used only for live data and pings, so it
always means "something is happening". All text colours are WCAG AA (at least 4.5 : 1), most AAA.

**Why these fonts?** Big Shoulders Display = condensed, industrial, like hull markings, so huge headlines still fit;
Newsreader = editorial serif for reading and the one italic word in a headline; IBM Plex Mono = instrument data.
All OFL-licensed and with Estonian letters.

**How is the page responsive?** Mobile-first CSS, breakpoints at 768 and 1200, CSS Grid + Flexbox, `clamp()` for
type, `<picture>` + `srcset` loads the right image for each screen.

**What is CLS and how did you avoid it?** Cumulative Layout Shift — content jumping while loading. Every image has
`width`/`height`, the display font is preloaded with `font-display: swap` and size-matched fallbacks, and the cards
are rendered into the HTML at build time. Result: CLS 0.

**Why Node.js + Express + SQLite?** The same language as the front-end (JavaScript), the same HTML templates on the
server, SQLite is one file — easy to install, no separate database server. Downside: for very heavy traffic
PostgreSQL would be better.

**How are passwords protected?** bcrypt hash (cost 12) — the password itself is never stored. At login the input is
compared with the hash.

**What is SQL injection and how do you prevent it?** If user text is put straight into an SQL statement, it can
change the statement (e.g. `' OR 1=1 --`). I only use parameterised queries
(`prepare('… WHERE slug = ?').get(slug)`). A test checks this.

**What is CSRF?** Another site submits a form in your browser's name (e.g. deletes an expedition). Protection: every
form has a random token tied to the session; the server checks it on every POST. No token → 403.

**Where are the secrets?** In `.env` (session secret, admin password, SMTP). `.env` is in `.gitignore`; Git only has
`.env.example`.

**Why validate on the server when the browser already checks?** Browser checks can be bypassed (DevTools, curl). The
server checks everything itself with zod schemas; errors are shown next to the form fields.

**How are images optimised?** Module 2: every image in 2–4 widths × AVIF + WebP. On admin upload the server does the
same (sharp).

**How was the Figma file made?** With a Figma plugin I wrote (`moodul1/figma-plugin/src/plugin.js`): it creates
Variables, text styles, components and all layouts with auto layout, then I saved the file as `.fig`. The layouts
use the same data and images as the website, so design and build match.

**Git workflow?** Each part on its own feature branch, merged into `main` with `--no-ff`; small imperative commits.

**Did you use AI?** Yes — Claude (Anthropic) for code, images and texts; it is documented (`promptid.md`, README,
the `Co-Authored-By` line in commits). Be ready to show you understand the code: pick one file per module and be
able to explain it line by line (e.g. `moodul3/src/js/ocean.js`, `moodul4/src/middleware/security.js`).
