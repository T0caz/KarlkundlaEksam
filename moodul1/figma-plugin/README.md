# Nautilus — Figma disainifaili generaator

`.fig` on Figma suletud failiformaat, mida väljaspool Figmat luua ei saa. Seepärast on disain kirjeldatud
**Figma pluginana**: see ehitab sinu Figma failis kogu kujunduse ühe käivitusega. Pärast salvestad faili
`.fig`-ina (**File → Save local copy…**).

## Mida plugin loob

| Figma leht | Sisu |
|---|---|
| 📘 Kaas | Kaanepilt: logo, teema, autor, eksami kood |
| 🎨 Disainisüsteem | Värvipalett, tüpograafia (18 tekstistiili), logo kõik variandid + kontrastitaustad, ikoonikomplekt (33 komponenti), vahed/ruudustik/ümarused, komponendid: Nupp (3 tüüpi × 2 suurust × Default/Hover), Märk, Valik (chip), Sisendväli (3 olekut), Ekspeditsiooni kaart (Default/Hover), Päis ja Jalus (Desktop/Tablet/Mobiil) |
| 🖥️ Desktop 1920 | 5 lehte (1920 px) + heleda teema variant (Kontakt) |
| 📟 Tablet 768 | 5 lehte (768 px) + avatud mobiilimenüü |
| 📱 Mobiil 390 | 5 lehte (390 px) + avatud mobiilimenüü |

Lisaks:
- **Figma Variables**: kollektsioon „Primitiivid” (kõik värvid, vahed, ümarused) ja „Teema” (režiimid **Tume** / **Hele**) — kõik kujunduse värvid on muutujatega seotud.
- **Auto-layout** igal raamil (kavandid on päriselt responsiivsed).
- **Klikitav prototüüp**: menüü, nupud, kaardid ja jaluse lingid viivad õigele lehele (Smart animate). Igal seadme lehel on oma voo algus („Nautilus Desktop / Tablet / Mobiil”).
- **Mikrointeraktsioonid**: nuppudel ja kaartidel on *While hovering → Hover-variant* (komponentide interaktsioonid).
- **Above the fold** joon igal kavandil (1080 / 1024 / 844 px).

## Käivitamine (umbes 2 minutit)

1. Ava **Figma Desktop** rakendus (arenduspluginaid saab importida ainult desktop-rakenduses).
2. Loo uus fail: **Drafts → New design file**.
3. Menüüst: **Plugins → Development → Import plugin from manifest…**
4. Vali see fail: `moodul1/figma-plugin/manifest.json`
5. Käivita: **Plugins → Development → Nautilus — disainifaili generaator**.
6. Oota 30–90 sekundit, kuni all ilmub teade „Valmis!”.
7. Salvesta: **File → Save local copy…** → `moodul1/Nautilus-disain.fig`

> Fondid Unbounded, Manrope ja JetBrains Mono on Google Fonts'i fondid ja Figmas olemas. Kui mõni puudub,
> kasutab plugin varuks fonti Inter ja kirjutab hoiatuse konsooli (**Plugins → Development → Show/Hide console**).

## PNG renderdused (moodul 1 väljund)

1. Mine lehele 🖥️ Desktop 1920, vali kõik raamid (**Ctrl/Cmd + A**).
2. Paremal **Export → + → PNG, 1x → Export**.
3. Korda Tableti ja Mobiili lehel. Salvesta kausta `moodul1/renderdused/`.

## Prototüübi vaatamine

Ava leht 🖥️ Desktop 1920 → paremal üleval ▶ **Present** (või vali voog „Nautilus Desktop”).

## Plugina muutmine

Lähtekood on `src/plugin.js`. Pärast muutmist ehita uuesti (kaustas `tools/`):

```bash
npm run figma        # ehitab code.js (pildid, logod, ikoonid, andmed sisse)
npm run figma-test   # jooksutab pluginat Figma API jäljendis ja kontrollib vigu
```
