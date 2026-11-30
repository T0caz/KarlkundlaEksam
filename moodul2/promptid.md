# Moodul 2 — AI-pildid: promptid ja dokumentatsioon

**Bränd:** Nautilus — süvamere uurimisjaam · **Teema:** vrakkide kaardistamine · **Põhivärv:** ploomililla `#9B5BC4`

> ⚠️ **Läbipaistvus:** KÕIK selle kausta pildid on AI-genereeritud.
> Logo ja selle embleem (moodul1/logo) EI ole siit pärit — need on eraldi vektorkujundus.

## Tööriist ja meetod

| | |
|---|---|
| **AI-tööriist / mudel** | Claude Opus 5.5 (Anthropic), kasutatud Claude Code'i kaudu |
| **Meetod** | Prompt → AI kirjutab pildi **koodina** (SVG-vektorillustratsioon või pikslipõhine müra + varjutus). Kood: [`tools/generate-images.mjs`](../tools/generate-images.mjs) |
| **Renderdus** | sharp 0.34.5 (libvips 8.17, librsvg 2.61) — SVG → PNG |
| **Seemned (seed)** | iga pildi juures; sama seeme annab alati täpselt sama pildi |
| **Litsents** | Anthropicu kasutustingimuste järgi kuuluvad väljundi õigused kasutajale, ärikasutus lubatud. Vesimärke ei ole. |
| **Taasloomine** | `cd tools && npm install && npm run images` |

**Miks selline meetod?** Kood-genereeritud illustratsioonid on 100% brändi paletis (värvid tulevad otse failist `tools/brand.mjs`), ühtses stiilis, teravad igas suuruses ning neid saab muuta ühe parameetriga (nt allveelaeva asukoht, seeme). Kui õpetaja nõuab klassikalist pildimudelit (Firefly, Midjourney jne), on iga pildi juures ka **alternatiivne prompt**, millega saab sama faili asendada — failinimed ja mõõdud jäävad samaks.

## Järeltöötlus ja veebi-optimeerimine (kõigil piltidel)

1. Originaal salvestatud kadudeta PNG-na → `originaalid/`
2. Vähendatud mitmesse laiusesse (srcset jaoks) → `veeb/` ja `moodul3/public/img/`
3. Formaadid: **AVIF** (kvaliteet 52, maskotil 60) ja **WebP** (kvaliteet 76, maskotil 82 + alfakanal)
4. Maskotil on läbipaistev taust (alfakanal säilitatud)
5. Sonarikaartidele lisati ülekiht: võrk, mõõtkava, sildid (tekst teisendatud kontuurideks)
6. Open Graph pilt `og-image.jpg` (1200×630): hero kärbitud + logo peale (mozjpeg q82)

Tulemus: hero 1600 px WebP ≈ 20 KB, AVIF ≈ 14 KB (originaal PNG ≈ 970 KB).

---

## 1. Hero-pilt avalehele

**Fail:** `hero-abyss` · 2400×1350 · seed 7 · laiused 640 / 1024 / 1600 / 2400
**Otstarve:** avalehe hero taust (LCP-pilt, laaditakse eelisjärjekorras)

**Prompt:**
> Create a wide 16:9 deep-sea hero illustration for "Nautilus", a deep-sea research station that takes visitors on submersible expeditions to shipwrecks. Stylised flat-vector look with soft glows. Water gradient from dim blue at the top to almost black at the bottom; faint sunlight rays from the top; hundreds of tiny marine-snow particles. On the right: a domed research station on the seabed with glowing lilac and mint windows and a green beacon on its antenna. In the centre: a plum-coloured tourist submersible facing left, its headlight cone lighting a half-buried wooden galleon in the distance. Glowing jellyfish in plum (#C9A0E6) and bioluminescent mint (#3CF0B1). Dark silhouetted seabed and sea fans in the foreground. Keep the left 45% dark and calm for the headline text. Palette only: abyss navy #080B1D, plum #9B5BC4, mint #3CF0B1.

**Alternatiivne prompt (Adobe Firefly / Midjourney):**
> deep sea research station on the ocean floor, glowing dome windows, small purple submersible with headlight beam illuminating a sunken wooden galleon, bioluminescent jellyfish, marine snow, dark navy and plum purple palette with mint green glow accents, stylised vector illustration, cinematic, empty dark space on the left for text, 16:9 --no text, watermark

---

## 2. Ekspeditsioonide pildid (galerii + detailleht) — 12 tk

Iga ekspeditsiooni kohta 2 illustratsiooni + 1 sonarikaart (vt punkt 4). Mõõdud 1600×1000, laiused 480 / 800 / 1200 / 1600.

| Fail | Seed | Prompt (lühidalt) |
|---|---|---|
| `exp-hobelovi-1` | 11 | 17. sajandi galeon "Hõbelõvi" Läänemere põhjas, kreenis −7°, murdunud mastid, auk pardas koos nähtavate roietega; vasakult tuleb ploomililla allveelaev, mille prožektor valgustab vraki; rohekas-sinine Läänemere vesi, valguskiired, kalaparv. |
| `exp-hobelovi-2` | 12 | Sama galeoni ahtri lähivaade (2,1× suum), kahuriavad ja ahtriaknad; paremalt roheline ROV-robot valgusega; esiplaanil merelehvikud. |
| `exp-pohjataht-1` | 21 | 1912. aasta aurik "Põhjatäht" Soome lahe põhjas; ROV skaneerib kere rohelise laservõrguga (kaardistamise efekt, hele skaneerimisjoon); laserikiired ROV-ist kerele. |
| `exp-pohjataht-2` | 22 | Auriku vööri lähivaade: illuminaatorid, roostejooned; paremal ülal allveelaev prožektoriga; kaks helendavat meduusi. |
| `exp-kuristiku-kroon-1` | 31 | Hüdrotermaalsed allikad 6100 m sügavusel: kolm musta korstnat suitsupilvedega, punaste otstega torujad ussid; nõlval lebab vana batüskaaf "Kroon"; ROV valgustab; peaaegu must vesi. |
| `exp-kuristiku-kroon-2` | 32 | Kahe musta suitsetaja lähivaade, esiplaanil suur torujate usside koloonia; vasakult ROV valguskoonus; roheline meduus. |
| `exp-jaalind-1` | 41 | Arktika: helesinine jäälagi koos jääpurikatega (brinicles), valgus paistab läbi jää; põhjas püstiste mastidega 1897. aasta parklaev "Jäälind"; allveelaev valgustab. |
| `exp-jaalind-2` | 42 | Jäälae lähivaade, allveelaev tõuseb jää poole; all paistavad parklaeva mastid; kalaparv. |
| `exp-polaris-1` | 51 | 1961. aastal tormis uppunud kaubalaev "Polaris Meridian" (meeskond päästeti) 1240 m sügavusel, kreenis −10°, lastikraanad; allveelaev prožektoriga; väga tume vesi. |
| `exp-polaris-2` | 52 | Kaubalaeva kere lähivaade rohelise skaneerimisvõrguga, ROV-i laserikiired. |
| `exp-amfoorad-1` | 61 | Rooma kaubalaeva amfooride kuhi liivasel põhjal 62 m sügavusel; heledam türkiissinine vesi, tugevad päikesekiired, kaks kalaparve, allveelaev. |
| `exp-amfoorad-2` | 62 | Amfooride lähivaade (2,1× suum), kahe sangaga savinõud, karbid ja ladestused nende pinnal. |

**Ühine stiiliosa (lisati igale promptile):**
> Stylised flat-vector underwater illustration, 16:10, soft glows and blur for depth, vignette, palette strictly from: abyss navy #04050D–#36407F, plum #45205D–#F6EEFB, bioluminescent mint #3CF0B1, coral accent #FF8A9B. No text, no logos.

**Alternatiivne prompt (näide, Firefly):**
> sunken 17th century wooden galleon tilted on the Baltic seabed, broken masts, purple submersible headlight illuminating the hull, teal-blue water, light rays, fish school, stylised vector illustration, plum and mint accents, 16:10, no text

---

## 3. Maskott "meduus" — 2 variatsiooni

**Failid:** `meduus-tervitab`, `meduus-avastaja` · 1200×1200 · läbipaistev taust · seed 71 / 72 · laiused 400 / 800

**Prompt (tervitab):**
> Friendly cartoon jellyfish mascot named "Medu" for the Nautilus deep-sea station. Round translucent plum-lilac bell with a radial gradient (light lilac top-left → plum #9B5BC4 → deep plum), soft white highlight, scalloped bottom edge, glowing mint spots. Big dark eyes with white sparkles, coral blush cheeks, small smile. Three soft oral arms and seven wavy tentacles ending in glowing mint dots. Soft plum halo. Transparent background, centred, no text.

**Prompt (avastaja):**
> Same jellyfish mascot as an explorer: winking, wearing a dark headband with a glowing mint headlamp, one tentacle waving, another holding a small glowing mint lantern. Transparent background.

**Järeltöötlus:** alfakanal säilitatud (WebP + AVIF läbipaistvusega).

---

## 4. Taust / tekstuur ja sonarikaardid

**Fail:** `tekstuur-kontuur` · 1600×1000 · läbipaistev · seed 909 · laiused 800 / 1600
**Prompt:**
> Seamless topographic contour-line texture for section backgrounds: thin lilac (#B47DD8) contour lines with every fifth line in mint (#3CF0B1), transparent background, subtle, like a bathymetric chart.

**Failid:** `sonar-hobelovi`, `sonar-pohjataht`, `sonar-kuristiku-kroon`, `sonar-jaalind`, `sonar-polaris`, `sonar-amfoorad` · 1600×1000 · seed 101–106 · laiused 480 / 800 / 1600
**Prompt:**
> Top-down multibeam sonar (MBES) bathymetry map of a shipwreck: hillshaded seabed relief with fine contour lines, the wreck as a raised elongated shape with a scour pit around it and a scattered debris field; colour map from abyss navy through plum and lilac to mint for the highest points. Overlay: faint grid, title label "MBES SKANN // <vraki nimi>", depth and ship type, 50 m scale bar, depth colour legend, north arrow, dashed survey circle.

**Kasutus:** ekspeditsiooni detaillehe karusellis 3. pildina ja avalehe kaardistamise sektsioonis.

---

## 5. Ikoonikomplekt

Veebilehe ikoonid (`moodul3/src/icons.svg`) on SVG-vektorid (2 px joon), mis on samuti Claude'i poolt koodina kirjutatud (mitte pildimudeli väljund). Need asuvad moodulis 1/3, sest neid kasutatakse kujunduses ja koodis otse vektorina.

## Failide ülevaade

- `originaalid/` — 22 PNG originaali (kadudeta)
- `veeb/` — optimeeritud WebP + AVIF (kõik srcset suurused) + `og-image.jpg`
- `manifest.json` — iga pildi mõõdud ja failisuurused (genereeritakse automaatselt)
