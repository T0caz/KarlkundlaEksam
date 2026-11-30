# Moodul 3 — Front-end

5 lehte (HTML + CSS + JavaScript), mis vastavad mooduli 1 kavanditele. Build: **Vite**.

| Leht | Fail |
|---|---|
| Avaleht | `index.html` |
| Ekspeditsioonide leht | `ekspeditsioonid.html` |
| Detailleht | `ekspeditsioon.html?id=hobelovi` (id järgi: hobelovi, pohjataht, jaalind, polaris, kuristiku-kroon, amfoorad) |
| Kontaktivorm | `kontakt.html` |
| Registreerimine + annetus | `registreeru.html` |

## Käivitamine (VS Code)

1. Ava kaust `moodul3` VS Code'is (*File → Open Folder*).
2. Ava terminal (*Terminal → New Terminal*) ja käivita:

```bash
npm install
npm run dev
```

3. Ava brauseris <http://localhost:5173>.

| Käsk | Mida teeb |
|---|---|
| `npm run dev` | arendusserver (muudatused näed kohe) |
| `npm run build` | kompileeritud väljund kausta `dist/` (minimeeritud HTML/CSS/JS) |
| `npm run preview` | näitab `dist/` versiooni: <http://localhost:4173> |
| `npm run lighthouse` | Lighthouse 5 lehel × mobiil/desktop → `lighthouse/` |
| `npm run screenshots` | täislehe kuvatõmmised → `../moodul1/renderdused/veebileht/` |

## Struktuur

```
moodul3/
├─ *.html                 5 lehte (päis/jalus lisatakse build'i ajal: <!-- @include header -->)
├─ vite.config.js         mitmeleheline build + väike HTML-plugin (include + andmetest kaardid)
├─ public/                pildid (img/ WebP+AVIF), favicon, manifest.webmanifest, sw.js
└─ src/
   ├─ partials/           head, header, footer, icons (SVG sprait)
   ├─ styles/             tokens.css (CSS-muutujad), base, components, layout, pages
   ├─ js/                 main.js, data.js, templates.js, slider.js, filters.js, detail.js, forms.js, reveal.js
   └─ assets/             fondid (woff2), logod (SVG)
```

## Mis on tehtud

**Nõuded:** semantiline HTML5 (`header`, `nav`, `main`, `section`, `article`, `footer`, `figure`, `table`, `dl`), lingitavad lingid,
3 breakpointi (mobiil < 768, tablet 768–1199, desktop ≥ 1200), `<picture>` + **AVIF/WebP** + `srcset`/`sizes`,
`loading="lazy"` kõigil allpool olevatel piltidel, `width`/`height` igal pildil (CLS = 0), hero pildi eellaadimine
(`fetchpriority="high"`), isehostitud fondid koos eellaadimisega.

**Lighthouse** (vt [lighthouse/README.md](lighthouse/README.md)): desktop 100/100/100/100 kõigil lehtedel; mobiil Performance 95–98,
Accessibility, Best Practices, SEO 100.

**Boonused:**
- **CSS-muutujad** (disainitokenid `tokens.css` = Figma Variables)
- **WCAG 2.2 AA:** kontrastid kontrollitud, *skip link*, nähtav fookus, ARIA (karussell, menüü, vormivead `aria-invalid` + `aria-describedby`),
  `prefers-reduced-motion` tugi, slaideri pausinupp, puutealad ≥ 24 px
- **Animatsioonid:** kerimisel ilmumine, hero parallaks, mullid, sonarirõngad, ujuv maskott, **View Transitions API** filtreerimisel,
  sügavusmõõtur (kerimine → 0…11 000 m)
- **Päris interaktiivsus:** töötavad filtrid + otsing + sorteerimine (olek URL-is), karussell (nupud, täpid, klaviatuur, pühkimine),
  galerii + täisekraani modaal (`<dialog>`), vormide valideerimine eesti keeles, annetuse kalkulaator
- **PWA:** manifest + service worker (offline)
- **Hostimine:** GitHub Pages (`.github/workflows/pages.yml` ehitab ja avaldab automaatselt)

## Git ja zip

`node_modules/` ja `dist/` on `.gitignore`-s. Enne zippimist kustuta `node_modules` (pakkimisskript `tools/pack.sh` teeb seda ise).
