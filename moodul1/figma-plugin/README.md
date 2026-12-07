# Nautilus v2 — Figma design file generator

`.fig` is Figma's closed file format; nothing outside Figma can write it. So the design is described as a
**Figma plugin** that builds the whole design inside a Figma file in one run. The result is then saved as a
`.fig` file (**File → Save local copy…**) — the finished file is `moodul1/Nautilus-design.fig`.

## What the plugin builds

| Figma page | Contents |
|---|---|
| 📘 Cover | Logo, theme, author, exam code |
| 🎨 Design system | Colour (all Variables + WCAG contrast list), type (16 text styles × device sizes), logo set on dark / light / plum / favicon backgrounds, 33 icon components, motion & interaction notes (the live ocean background), grid & spacing. Components: Button (Plum / Line × Default / Hover), Status tag (Open / Few / Sold / News), Chip, Underline input (Default / Focus / Error), Log entry card (Default / Hover), Header and Footer (Desktop / Tablet / Mobile) |
| 🖥️ Desktop 1920 | 5 pages (1920 px) + a light-theme variant of Contact |
| 📟 Tablet 768 | 5 pages (768 px) + open mobile menu |
| 📱 Mobile 390 | 5 pages (390 px) + open mobile menu |

Also:
- **Figma Variables** — collection *Nautilus / Primitives* (every colour, spacing step, radius, rule opacity) and
  *Nautilus / Theme* with modes **Dark (ocean)** and **Light (paper)**. Colours in the layouts are bound to them.
- **Auto layout** on every frame, so the layouts actually reflow.
- **Clickable prototype** — navigation, buttons, cards, the "next descent" panel and footer links go to the right
  page (Smart animate; the mobile menu slides in). Each device page has its own flow start.
- **Micro-interactions** — buttons and log entry cards swap to their Hover variant *while hovering*.
- **Above-the-fold line** on every layout (1080 / 1024 / 844 px).
- The page background is the same plankton dot field the website draws live with WebGL.

## Run it (about 2 minutes)

1. Open the **Figma Desktop** app (development plugins can only be imported there).
2. Create a new file: **Drafts → New design file**.
3. Menu: **Plugins → Development → Import plugin from manifest…** and pick `moodul1/figma-plugin/manifest.json`.
4. Run **Plugins → Development → Nautilus v2 — design file generator**.
5. Wait 30–90 s for "Done!".
6. Save: **File → Save local copy…** → `moodul1/Nautilus-design.fig`.

> Big Shoulders Display, Newsreader and IBM Plex Mono are Google Fonts, which Figma has built in. If one is missing
> the plugin falls back to Inter and writes a warning to the console (**Plugins → Development → Show/Hide console**).

## PNG renders (module 1 output)

Select all frames on a device page (**Cmd/Ctrl + A**) → right panel **Export → PNG 1x → Export**, into
`moodul1/renderdused/figma/`. Repeat for Tablet and Mobile.

## Changing the plugin

Source: `src/plugin.js` (the first version is kept as `src/plugin-v1.js`). After a change, rebuild in `tools/`:

```bash
npm run figma        # builds code.js with images, logos, icons and site data embedded
npm run figma-test   # runs the plugin against a Figma API mock and reports API misuse
```
