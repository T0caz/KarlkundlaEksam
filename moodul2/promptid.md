# Module 2 — AI images: prompts and documentation

**Brand:** Nautilus — deep-sea research station · **Theme:** shipwreck mapping · **Client colour:** plum-lilac `#A066C4`

> ⚠️ **Transparency:** EVERY image in this folder was made with AI (Claude). They are not photographs and do not
> show real wrecks. The logo (moodul1/logo) does **not** come from here.

## Tool and method

| | |
|---|---|
| **AI tool / model** | Claude Opus 5.5 (Anthropic), used through Claude Code |
| **Method** | Prompt → the AI writes the image **as code**: a procedural 3D scene (a "point cloud" of up to ~120,000 points), a virtual camera and a renderer. Code: [`tools/generate-images.mjs`](../tools/generate-images.mjs) |
| **Rendering** | Node.js + sharp 0.34 (libvips). Points are projected with a pinhole camera, depth-fogged, additively blended, then bloomed (blur + screen). HUD text is drawn from IBM Plex Mono glyph outlines (opentype.js) |
| **Seeds** | listed for every image; the same seed always gives exactly the same picture |
| **Licence** | Under Anthropic's terms the rights to the output belong to the user; commercial use allowed. No watermarks. |
| **Re-create** | `cd tools && npm install && npm run images` (one image: `node generate-images.mjs scan-silver-lion-1`) |

**Why this method?** Real wreck surveys are published as sonar point clouds and photogrammetry scans, so the whole
site uses that visual language instead of "fantasy underwater art" that every AI site has. Code-generated renders
are 100 % on the brand palette (colours come straight from `tools/brand.mjs`), consistent with each other, and can
be changed with one parameter (camera angle, seed, point count). For each image there is also an **alternative
prompt** for a classic image model (Firefly, Midjourney, etc.) — the file names and sizes stay the same, so a
replacement drops straight in.

### Iterations (what changed and why)

| Round | Problem | Fix |
|---|---|---|
| 1 | Wrecks sank into the seabed, only the masts were visible | hull raised (`y 3.2 / 3.6`) and the seabed "scour" pit made shallower |
| 2 | Renders too dark on a dark page | `gain` parameter added (0.6 scans, 1.1 mascot) and exposure 1.3 for the mascot |
| 3 | Mascot seen from below looked like a blob | camera moved above the bell, so the ring of the bell and the trailing tentacles read |
| 4 | HUD text was a system font | HUD labels drawn from IBM Plex Mono outlines so they match the site's data font |

## Post-processing and web optimisation (all images)

1. Original saved as lossless PNG → `originaalid/`
2. Resized to several widths for `srcset` → `veeb/` and `moodul3/public/img/`
3. Formats: **AVIF** (quality 55, mascot 60) and **WebP** (quality 78, mascot 84 with alpha)
4. The mascot keeps a transparent background (alpha channel)
5. Scans get a HUD overlay (catalogue number, depth, point count, scale bar); sonar maps get a grid and labels
6. Open Graph image `og-image.jpg` (1200×630): the hero scan cropped, mozjpeg q84

Result: hero 1600 px — WebP 72 KB, AVIF 52 KB (original PNG 4.1 MB).

---

## 1. Hero scan — station and wreck

**File:** `hero-scan` · 2400×1350 · seed 7 · widths 640 / 1024 / 1600 / 2400
**Use:** Open Graph / social preview and the station section; the live page background is the WebGL dot field

**Prompt:**
> Render a wide 16:9 point-cloud scan of the seabed at night, as if captured by a research ROV's lidar. Only points,
> no surfaces. Left: a 17th-century wooden galleon lying on its side, half buried, with a scour pit around the hull.
> Right: a small domed research station on legs. Two jellyfish drift above it, the larger one in the upper centre.
> Fill the water with 90,000 points of marine snow that fade with distance. Points are bone-white `#EDE6DF` and
> plum `#A066C4`, a few signal-orange `#FF6B3D`, on ink `#0B0812`. Soft bloom, strong depth fog. Keep the left
> third calm for text.

**Alternative prompt (image model):** *"Lidar point-cloud scan of a sunken wooden galleon and a small domed seabed
research station, millions of tiny glowing dots, bone white and plum purple on near-black violet, depth fog,
scientific visualisation, no text, 16:9"*

## 2. Expedition scans — 6 wrecks × 2 views (12 images)

**Files:** `scan-<id>-1` (wide view) and `scan-<id>-2` (close view) · 1600×1000 · widths 480 / 800 / 1200 / 1600
**Use:** expedition cards (log entries), dive reel, gallery on the detail page

| id | Catalogue | Scene | Seed |
|---|---|---|---|
| silver-lion | NX-0118 | 17th-c. galleon, intact masts, Baltic Sea, 118 m | 11 |
| northern-star | NX-0086 | steamship broken at midships, Gulf of Finland, 86 m | 21 |
| ice-bird | NX-0310 | three-masted barque under ice, Arctic, 310 m | 41 |
| polaris-meridian | NX-1240 | 70 m freighter with deck cranes, North Atlantic, 1,240 m | 51 |
| abyss-crown | NX-6100 | hydrothermal vent chimneys + a lost bathyscaphe, Pacific, 6,100 m | 31 |
| amphora-wreck | NX-0062 | Roman amphora field, Mediterranean, 62 m | 61 |

**Prompt (template, `<scene>` from the table):**
> Build `<scene>` as a procedural 3D point cloud: a noisy seabed with a scour pit where the hull rests, the vessel
> made of lines, cylinders and boxes sampled into points, slightly rolled and buried. Add 30,000 points of marine
> snow. View 1: wide three-quarter view from 25 m away. View 2: close view of the most recognisable detail (stern,
> boiler, cranes, chimneys, amphora pile). Palette: ink background, bone and plum points, signal orange only on the
> highest points. Overlay a HUD in IBM Plex Mono: top-left "SCAN <catalogue> / <NAME>", top-right "DEPTH <m>",
> bottom-left "POINTS <count> · RES 2 CM", bottom-right a scale bar (10 m or 2 m).

**Alternative prompt:** *"Photogrammetry point-cloud scan of `<scene>` on the seabed, glowing dots, bone white and
plum on black, technical HUD overlay with catalogue number and depth, scientific visualisation, 16:10"*

## 3. Multibeam sonar maps (6 images)

**Files:** `sonar-<id>` · 1600×1000 · seed 100 + index · widths 480 / 800 / 1200 / 1600
**Use:** third gallery image on the detail page; the contact page map card (`sonar-northern-star`)

**Prompt:**
> Make a top-down multibeam sonar bathymetry map of the seabed around `<wreck>`: value-noise terrain, the wreck as a
> raised elongated shape with a scour shadow, survey track lines. Colour map from ink → deep plum → plum → lilac →
> bone → pale orange for the shallowest points. Add a fine grid, a north arrow, a scale bar and a label with the
> catalogue number and depth.

**Alternative prompt:** *"Multibeam sonar bathymetry map of a shipwreck on the seabed, top-down, purple-to-white
colour ramp on black, survey grid and scale bar, scientific chart style"*

## 4. Mascot "Medu" the jellyfish — 2 variations

**Files:** `medu-1` (resting, from above) and `medu-2` (pulsing, swaying, side view) · 1200×1200 · transparent ·
seeds 71 / 72 · widths 400 / 800
**Use:** "Specimen 001" card on the home page; brand character for social posts

**Prompt:**
> Build the brand mascot, a friendly moon jellyfish called Medu, as a point cloud: a dome-shaped bell with a ring of
> four gonads (the "N" lettermark's bell), frilled oral arms and 24 long trailing tentacles. Variation 1: calm,
> camera slightly above. Variation 2: the bell contracting (pulse 0.85) and tentacles swaying (1.6), camera from
> the side. Plum and lilac points with a bone-white rim, transparent background, no text.

**Alternative prompt:** *"Cute moon jellyfish mascot made of glowing particles, plum and lilac with white rim,
transparent background, centred, no text"*

## 5. Dot field (static frame of the live background)

**File:** `dot-field` · 1920×1080 · seed 3 · widths 960 / 1920
**Use:** background of every Figma layout; reference frame for the WebGL animation (`moodul3/src/js/ocean.js`)

**Prompt:**
> Scatter 54,000 points along three wide cubic-Bézier "currents" that cross the frame like plankton streams.
> Points are distributed with a soft gaussian falloff across each current. 45 % bone, 51 % plum, 4 % signal orange,
> random brightness 35–100 %, on ink `#0B0812`.

---

## Files

| Original (`originaalid/`) | Size | Web versions (`veeb/`) |
|---|---|---|
| hero-scan.png | 2400×1350 | 640 / 1024 / 1600 / 2400 · AVIF + WebP |
| scan-<id>-1.png, scan-<id>-2.png (12) | 1600×1000 | 480 / 800 / 1200 / 1600 · AVIF + WebP |
| sonar-<id>.png (6) | 1600×1000 | 480 / 800 / 1200 / 1600 · AVIF + WebP |
| medu-1.png, medu-2.png | 1200×1200 (alpha) | 400 / 800 · AVIF + WebP |
| dot-field.png | 1920×1080 | 960 / 1920 · AVIF + WebP |

**22 originals** (requirement: at least 6). `manifest.json` lists the exact pixel sizes.

## How the images are used on the site

- `<picture>` with AVIF → WebP → `<img>` fallback and `srcset` + `sizes` for every width.
- `width` / `height` attributes on every `<img>` (no layout shift), `loading="lazy"` + `decoding="async"` below the
  fold.
- Every image has a descriptive `alt` written for the content (e.g. *"Point-cloud scan of The Silver Lion galleon
  lying on its side in the Gotland Deep"*).
