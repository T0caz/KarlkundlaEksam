# Moodul 1 — Veebikujundus

**Teema:** Süvamere uurimisjaam — vrakkide kaardistamine · **Klient:** Nautilus · **Maskott:** meduus ·
**Logo stiil:** lettermark · **Eelisvärv:** ploomililla

## Sisu

| Kaust / fail | Mis see on |
|---|---|
| `logo-protsess/` | **Logo tegemise juhend ja mall:** [LOGO-JUHEND.md](logo-protsess/LOGO-JUHEND.md), [PROTSESS.md](logo-protsess/PROTSESS.md), prinditavad visandi- ja ruudustikulehed, fondivõrdlus |
| `figma-plugin/` | Figma plugin, mis loob kogu disainifaili (vt [figma-plugin/README.md](figma-plugin/README.md)) |
| `Nautilus-disain.fig` | **Sinu salvestatud Figma fail** (tekib pärast plugina käivitamist: File → Save local copy) |
| `logo/svg/` | Logo 20 varianti SVG-na + favicon |
| `logo/png/` | Samad läbipaistva taustaga PNG-na + favicon 16/32/48/180/192/512 + `favicon.ico` |
| `logo/nautilus-logo-kontrastitest.png` | Logo heledal, tumedal ja brändivärvil + WCAG kontrastsuhted |
| `fonts/` | Kasutatud fondid (woff2) + litsentsid (SIL OFL) |
| `renderdused/veebileht/` | Täislehe renderdused 5 lehte × 3 seadet (1920 / 768 / 390) koos *above the fold* joonega |
| `renderdused/` | Siia ekspordi ka Figma kavandite PNG-d (juhend plugina README-s) |

## Logo

Lettermark **N**: N-tähe kohal on meduusi kelluke (embleem), külgedel kaks kombitsat, kellukesel helendavad rohelised täpid.
- **big** — sümbol + NAUTILUS + „SÜVAMERE UURIMISJAAM” (horisontaalne ja vertikaalne)
- **medium** — lihtsustatud sümbol (ühtlane värv, ilma kombitsateta) + NAUTILUS
- **small** — ainult sümbol (ikoon, favicon)
- värviteemad: `dark` (tumedale taustale), `light` (heledale), `black` ja `white` (ühevärvilised)
- tekstid on teisendatud kontuurideks (path), font: Unbounded SemiBold / Regular
- `.ai` fail: ava `logo/svg/nautilus-big-horizontal-dark.svg` Illustratoris → *Save As → Adobe Illustrator (.ai)*

> ⚠️ **Eksami reegel:** „Logo pead ise kujundama ja looma — AI-genereeritud logo EI ole lubatud.”
> Need logofailid on loodud koos AI-ga (Claude). Joonista logo Illustratoris või Figmas ise ümber (võid neid kasutada visandina)
> ja asenda failid enne esitamist — juhend: [logo-protsess/LOGO-JUHEND.md](logo-protsess/LOGO-JUHEND.md).
> Impordiskript `tools/import-own-logo.mjs` kontrollib sinu faile ja paneb need projekti.

## Värvipalett

Põhivärv **ploomililla `#9B5BC4`** (plum-500). Selle ümber: 10-astmeline lilla skaala, tumedad süvamere sinised (taustad)
ja bioluminestsentsi meenutav roheline aktsent.

| Roll | Värv | Kontrast tumedal taustal `#080B1D` |
|---|---|---|
| Taust | `#080B1D` abyss-900, `#04050D` abyss-950 | — |
| Pinnad | `#0E1330`, `#161C44` | — |
| Põhivärv | `#9B5BC4` plum-500 | (dekoratiivne) |
| Nupud | `#7E40A6` plum-600 + valge tekst | 6,6 : 1 ✅ AA |
| Lingid | `#C9A0E6` plum-300 / `#DCC2F0` plum-200 | 9,0 : 1 ✅ AAA |
| Aktsent | `#3CF0B1` glow-400 | 13,3 : 1 ✅ AAA |
| Tekst | `#ECEAF7` / `#B4B6D8` / `#8C91BD` | 16,4 / 9,9 / 6,4 ✅ |
| Viga | `#FF8A9B` coral | 8,7 : 1 ✅ |

## Tüpograafia

- **Unbounded** (pealkirjad, numbrid) — lai geomeetriline kiri, meenutab tehnilisi silte ja sukeldumisseadmeid; huvitav, aga loetav.
- **Manrope** (põhitekst) — selge ja sõbralik, hea ekraanil lugeda.
- **JetBrains Mono** (andmed: sügavus, koordinaadid, kuupäevad) — „mõõteriista” tunne.

Kõik kolm on Google Fonts / SIL Open Font License (vaba ärikasutus) ja toetavad eesti tähti õ ä ö ü š ž.

## Disaini põhimõtted

- **Sügavuse metafoor:** leht on nagu laskumine — paremal servas sügavusmõõtur (0 → 11 000 m), päises sügavusnäidik.
- **Sihtgrupp:** seiklushimulised täiskasvanud (25–55), ajaloohuvilised, mereteaduse toetajad → dramaatiline tume visuaal,
  aga selge struktuur ja suured nupud.
- **Ruudustik:** desktop 1920 px (sisu 1440 px, 3 veergu), tablet 768 px (2 veergu), mobiil 390 px (1 veerg).
- **Navigatsioon:** 4 peamenüü punkti + nähtav „Broneeri” nupp; mobiilis täisekraani menüü.
- **Inspiratsioon:** Neal Agarwal'i „The Deep Sea” (kerimine = sügavus), OceanX, tumedad bioluminestsentsiga teemad.
