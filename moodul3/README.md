# Module 3 — Front-end

5 pages (HTML + CSS + JavaScript) built from the module 1 layouts. Build tool: **Vite**.

| Page | File |
|---|---|
| Home | `index.html` |
| Expeditions | `expeditions.html` |
| Expedition detail | `expedition.html?id=silver-lion` (ids: silver-lion, northern-star, ice-bird, polaris-meridian, abyss-crown, amphora-wreck) |
| Contact form | `contact.html` |
| Booking + donation | `register.html` |

## Run it (VS Code)

1. Open the `moodul3` folder in VS Code (*File → Open Folder*).
2. Open a terminal (*Terminal → New Terminal*) and run:

```bash
npm install
npm run dev
```

3. Open <http://localhost:5173> in the browser.

| Command | What it does |
|---|---|
| `npm run dev` | development server (changes show instantly) |
| `npm run build` | compiled output in `dist/` (minified HTML/CSS/JS) |
| `npm run preview` | serves the `dist/` build at <http://localhost:4173> |
| `npm run lighthouse` | Lighthouse on 5 pages × mobile/desktop → `lighthouse/` |
| `npm run screenshots` | full-page screenshots → `../moodul1/renderdused/website/` |

## Structure

```
moodul3/
├─ *.html                 5 pages (header/footer are included at build time: <!-- @include header -->)
├─ vite.config.js         multi-page build + a small HTML plugin (includes + cards rendered from data)
├─ public/                images (img/ WebP + AVIF), favicon, manifest.webmanifest, sw.js
└─ src/
   ├─ partials/           head, header, footer, icons (SVG sprite)
   ├─ styles/             tokens.css (CSS variables = Figma Variables), base, components, layout, pages
   ├─ js/                 main.js, ocean.js (WebGL background), live.js (clock, countdown, counters, reticle),
   │                      data.js, templates.js, slider.js, filters.js, detail.js, forms.js, reveal.js
   └─ assets/             fonts (woff2), logos (SVG)
```

## The live ocean (`src/js/ocean.js`)

- **WebGL**, one draw call: ~44,000 points placed along three cubic Bézier "currents"; the vertex shader sways them
  on 24–52 s cycles, so the CPU does almost nothing per frame.
- **Pointer = diver's lamp:** dots near the pointer brighten and part; the field leans with the pointer (parallax by
  depth).
- **Click = sonar ping:** a ring travels out through the dots and lights them signal orange. An ambient ping runs
  every 7 s.
- **Scroll = descent:** the field rises and thins out; the header readout counts depth 0 → 11,000 m.
- Starts after `load` in an idle callback, pauses when the tab is hidden, caps the pixel ratio,
  `prefers-reduced-motion` draws one still frame, and without WebGL a CSS gradient stays.

## Requirements met

**Required:** semantic HTML5 (`header`, `nav`, `main`, `section`, `article`, `footer`, `figure`, `table`, `dl`),
real links between pages, 3 breakpoints (mobile < 768, tablet 768–1199, desktop ≥ 1200), `<picture>` + **AVIF/WebP**
+ `srcset`/`sizes`, `loading="lazy"` on every image below the fold, `width`/`height` on every image (CLS ≈ 0),
self-hosted fonts with the display font preloaded.

**Lighthouse** (see [lighthouse/README.md](lighthouse/README.md)): desktop 100/100/100/100 on every page; mobile
Performance 95–99, Accessibility, Best Practices and SEO 100.

**Bonus:**
- **CSS variables** (design tokens in `tokens.css` = the Figma Variables)
- **WCAG 2.2 AA:** contrast checked, skip link, visible focus, ARIA (reel, menu, form errors with `aria-invalid` +
  `aria-describedby`), `prefers-reduced-motion`, reel pause button, touch targets ≥ 24 px
- **Animation:** the interactive WebGL ocean, scroll reveals, count-up stats, a live station clock and a countdown
  to the next descent, a sonar-reticle cursor, card scan-line hover, **View Transitions API** when filtering
- **Real interactivity:** working filters + search + sort (state in the URL), reel (buttons, dots, keyboard, swipe),
  gallery + full-screen modal (`<dialog>`), form validation, donation calculator
- **PWA:** manifest + service worker (offline)
- **Hosting:** GitHub Pages — <https://t0caz.github.io/KarlkundlaEksam/> (`.github/workflows/pages.yml` builds and publishes on every push to `main`)

## Git and zip

`node_modules/` and `dist/` are in `.gitignore`. Delete `node_modules` before zipping (`tools/pack.sh` does it).
