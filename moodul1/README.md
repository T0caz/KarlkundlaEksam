# Module 1 — Web design

**Theme:** deep-sea research station — shipwreck mapping · **Client:** Nautilus · **Mascot:** jellyfish ("Medu") ·
**Logo style:** lettermark · **Client colour:** plum-lilac

## Contents

| Folder / file | What it is |
|---|---|
| `Nautilus-design.fig` | **The Figma design file** — cover, design system, 5 pages × 3 devices, prototype |
| `figma-plugin/` | The Figma plugin that builds the design file (see [figma-plugin/README.md](figma-plugin/README.md)) |
| `renderdused/figma/` | PNG exports of every Figma frame (5 pages × Desktop 1920 / Tablet 768 / Mobile 390 + mobile menu, light theme, design system, cover) |
| `renderdused/website/` | Full-page screenshots of the finished website, same 5 pages × 3 devices, for comparing build ⇄ design |
| `logo-protsess/` | **Logo guide and templates:** [LOGO-JUHEND.md](logo-protsess/LOGO-JUHEND.md), [PROTSESS.md](logo-protsess/PROTSESS.md), printable sketch and grid sheets, font comparison |
| `logo/svg/` | Logo in 20 variants as SVG + favicon |
| `logo/png/` | The same as transparent PNG + favicon 16/32/48/180/192/512 + `favicon.ico` |
| `logo/nautilus-logo-kontrastitest.png` | Logo on light, dark and brand backgrounds + WCAG contrast ratios |
| `fonts/` | The fonts used (woff2) + licences (SIL OFL) |

## Concept — "the instrument log"

Most dive and ocean sites look the same: a turquoise stock photo, a gradient, rounded cards and "Explore the deep".
Nautilus is designed as **a research station's instrument log** instead:

- **The background is alive.** ~44,000 plankton dots drift in three currents (WebGL). The pointer is a diver's lamp
  (dots brighten and part), a click sends a **sonar ping** that ripples through the field in signal orange, and
  **scrolling is diving** — the field thins out and the depth readout counts down to 11,000 m. Inspired by the
  interactive particle background on aiken.ee, but drawn as ocean currents rather than copied.
- **Everything is data.** Numbered sections (01–05), catalogue numbers (NX-0118), a live station clock (Tallinn),
  a countdown to the next descent, a depth gauge on every expedition, coordinates.
- **Images are scans, not photos.** Every picture is a lidar-style point cloud or a multibeam sonar map — the way
  real wreck surveys are published (module 2).
- **Editorial, not "app".** Huge condensed headlines with one serif-italic word, 1 px hairline rules, square
  corners, a paper "boarding pass" for the booking summary.

Research: Neal Agarwal's *The Deep Sea* (scroll = depth), OceanX and Schmidt Ocean Institute (expedition logs),
NOAA Ocean Exploration (dive logs and catalogue numbers), aiken.ee (interactive particle field).

## Logo

Lettermark **N** with a jellyfish bell above it (the mascot's bell).
- **big** — symbol + NAUTILUS + "DEEP-SEA RESEARCH STATION" (horizontal and vertical)
- **medium** — simplified symbol + NAUTILUS
- **small** — symbol only (icon, favicon)
- colour versions: `dark` (for dark backgrounds), `light` (for light), `black` and `white` (one colour)
- text converted to outlines; fonts Big Shoulders Display ExtraBold and IBM Plex Mono Medium
- `.ai` file: open `logo/svg/nautilus-big-horizontal-dark.svg` in Illustrator → *Save As → Adobe Illustrator (.ai)*

> ⚠️ **Exam rule:** "You must design and create the logo yourself — an AI-generated logo is NOT allowed."
> These logo files were made with AI (Claude) as a placeholder. Draw your own logo in Illustrator or Figma (you may use
> these as a sketch) and replace the files before handing in — guide: [logo-protsess/LOGO-JUHEND.md](logo-protsess/LOGO-JUHEND.md).
> `tools/import-own-logo.mjs` checks your files and puts them into the project.

## Colour

Client colour **plum-lilac `#A066C4`** (plum-500), with a 9-step plum scale around it. Ink is the violet-black of
water at depth, bone is a warm paper white, and **signal orange** (the colour of ROVs and life jackets) is used only
for live data, pings and urgency.

| Role | Colour | Contrast on ink `#0B0812` |
|---|---|---|
| Background | ink `#0B0812`, ink-0 `#070509` | — |
| Surfaces | `#120D1B`, `#1B1428` | — |
| Client colour | plum-500 `#A066C4` | 4.9 : 1 ✅ AA |
| Buttons | plum-400 `#B085D2` + ink text | 6.7 : 1 ✅ AA |
| Accent text | plum-300 `#C29FDB` | 8.4 : 1 ✅ AAA |
| Signal | `#FF6B3D` | 7.0 : 1 ✅ AAA |
| Text | bone `#EDE6DF` / `#BCB2BD` / `#918699` | 16.1 / 9.6 / 5.7 ✅ |
| Error | coral `#FF7D8E` | 8.0 : 1 ✅ |

In Figma every colour is a **Variable** (*Nautilus / Primitives* + *Nautilus / Theme*). Figma's free plan allows
one mode per collection, so the light (paper) theme is shown as a recoloured copy of the Contact page bound to the
light tokens; on a paid plan the plugin adds a real Light mode.

## Type

- **Big Shoulders Display ExtraBold** (headlines, numbers) — condensed and industrial, like stencilled hull
  markings; very big but easy to read.
- **Newsreader** (body text, one italic word per headline) — an editorial serif made for screens; gives the "log
  book" voice.
- **IBM Plex Mono** (labels, data, buttons) — the instrument readout.

All three are Google Fonts under the SIL Open Font License (free commercial use) and support Estonian õ ä ö ü š ž.

## Design principles

- **Audience:** adventurous adults (25–55), history fans and ocean-science supporters → dramatic dark visuals,
  but a clear structure, big type and large buttons.
- **Grid:** desktop 1920 px (content 1520 px, 3 columns), tablet 768 px (2 columns, 32 px gutter), mobile 390 px
  (1 column, 20 px gutter).
- **Navigation:** 4 numbered menu items + a visible "Book a dive" button; on mobile a full-screen menu.
- **Above the fold:** marked on every layout (1080 / 1024 / 844 px). The hero headline, the lead, both main actions
  and the next-descent countdown are above it on every device.
- **Accessibility:** WCAG AA contrast everywhere, visible focus, a skip link, real text (no text in images),
  `prefers-reduced-motion` shows a still ocean.
