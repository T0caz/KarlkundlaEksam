# Logo juhend: tee Nautiluse logo ise

Eksam ütleb: *„Logo pead ise kujundama ja looma — AI-genereeritud logo EI ole lubatud.”*
See juhend viib sind paberivisandist valmis failideni. Iga sammu järel salvestad tulemuse kausta `logo-protsess/`
ja kirjutad paar rida faili [PROTSESS.md](PROTSESS.md). Nii on sul kaitsmisel **päris** tegemislugu.

**Aeg:** 2 õhtut (umbes 5–6 tundi). **Vaja läheb:** paber, pliiats, printer (või ruuduline vihik), telefon, Figma (tasuta) või Illustrator.

| Kaust | Mis sinna läheb |
|---|---|
| `01-uurimine/` | inspiratsiooni ekraanipildid + allikad |
| `02-visandid/` | visandilehe fotod (prindi `visandileht-A4.pdf`) |
| `03-fondid/` | fondivõrdlus (`fondivordlus.png`) + sinu proovid |
| `04-digitaalne/` | täpsustamise lehe foto, Figma/Illustratori vaheversioonid v1, v2, v3 |
| `05-variandid/` | kõigi variantide ülevaatepilt |
| `06-kontrastitest/` | logo heledal, tumedal ja lilla taustal + kontrastsuhted |
| `07-lopp/` | **lõplikud SVG-failid** täpselt nõutud nimedega (vt samm 8) |

---

## Eksami nõuded (kontrollnimekiri)

- [ ] Logo põhineb nimel **„Nautilus”**, stiil **lettermark** (tähtedest logo); võib sisaldada embleemi „meduus”
- [ ] **Vektoris** (Illustrator / Figma / Inkscape), **tekst kontuurideks**, ei mingit pikslipilti
- [ ] 3 suurust: **big** (sümbol + nimi), **medium** (lihtsustatud), **small** (ikoon)
- [ ] **horisontaalne** ja **vertikaalne** paigutus
- [ ] **must** ja **valge** ühevärviline versioon
- [ ] **favicon**
- [ ] kontrastitest: hele taust, tume taust, brändivärv (WCAG)
- [ ] failid: **.svg**, **.ai** (või algfail — Figma puhul `.fig`), **.png** läbipaistva taustaga

---

## Samm 1 — Uurimine (30 min)

1. Kirjuta PROTSESS.md-sse **5 märksõna**, mida logo peaks tunda andma (nt sügavus, uudishimu, teadus, turvalisus, salapära — vali ise).
2. Vaata 8–10 **lettermark-logo** näidet (otsi „lettermark logo”, „monogram logo”). Tee ekraanipilt kausta `01-uurimine/`
   ja kirjuta üles allikas ning mis sulle meeldis. **Inspiratsiooniks, mitte kopeerimiseks.**
3. Mõtle läbi küsimused (vastused kirjuta PROTSESS.md-sse):
   - Kuidas saab **N-tähe** ja **meduusi** ühendada? Kas meduus on tähe sees, kohal, ümber, või on täht ise meduus?
   - Millised meduusi osad on kõige äratuntavamad (kelluke, kombitsad, helendus)?
   - Kas N-i kaldjoon võiks olla midagi muud (laine, kombits, sonarikiir, valgusvihk)?
   - Mis jääb alles, kui logo on **16 px** suurune (brauseri vahekaardi ikoon)?

## Samm 2 — Visandid käsitsi (45 min)

1. Prindi [`02-visandid/visandileht-A4.pdf`](02-visandid/visandileht-A4.pdf) (või joonista ruudulisse vihikusse 6 kasti).
2. **20 minutiga vähemalt 6 erinevat ideed.** Ära tee ilusaks — eesmärk on ideede hulk. Proovi erinevusi:
   täht sees / kõrval · joon / täidetud kujund · ümar / nurgeline · sümmeetriline / mitte.
3. Märgi 3 parimat ja kirjuta märksõnad. Vali **2 parimat** ja joonista need suuremalt
   [`04-digitaalne/taepsustamise-leht-A4.pdf`](04-digitaalne/taepsustamise-leht-A4.pdf) ruudustikule.
4. Joonista sama lehe alla märk **64 / 32 / 16 px** suuruses. Kui see on 16 px juures puder, lihtsusta.
5. Pildista kõik lehed → `02-visandid/visandid-1.jpg`, `04-digitaalne/taepsustus-1.jpg` jne.

## Samm 3 — Font sõnamärgile (20 min)

Ava [`03-fondid/fondivordlus.png`](03-fondid/fondivordlus.png) — seal on „NAUTILUS” seitsmes vabalitsentsiga fondis
(kõigil on eesti tähed olemas). Vali üks ja kirjuta PROTSESS.md-sse **miks** (iseloom, loetavus väikeses suuruses,
kuidas sobib sinu märgiga) ja miks teised ei sobinud.
Vihje: Unbounded on veebilehe pealkirjade font — sama font logos teeb brändi ühtseks, aga teine font on samuti lubatud.

## Samm 4 — Digitaalne joonistamine (1,5–2 h)

### Figmas
1. Uus fail **„Nautilus logo”**. Tee raam 512 × 512 (**F**). Lohista visandi foto sisse, pane läbipaistvus 30% ja lukusta (**Shift + Ctrl/Cmd + L**).
2. Raamile ruudustik: paremal *Layout grid* → *Grid*, 32 px.
3. Joonista kujunditega: ellips (**O**), ristkülik (**R**), pliiats (**P**). Kujundite liitmine/lahutamine: ülal
   *Boolean groups* → Union / Subtract / Intersect. Joonte paksus *Stroke*; lõpuks joon kujundiks:
   **Outline stroke** (Ctrl/Cmd + Shift + O).
4. Sõnamärk: tekst (**T**) „NAUTILUS”, valitud font, proovi tähevahet (*Letter spacing*). Kontuurideks: vali tekst →
   **Flatten** (Ctrl/Cmd + E). (SVG ekspordil on ka linnuke *Outline text*.)
5. Tee sümbolist komponent (**Ctrl/Cmd + Alt + K**) nimega „Sümbol” ja sõnamärgist „Sõnamärk” — siis muutub iga variant korraga.
6. **Salvesta vaheversioonid:** *File → Save to version history* (Ctrl/Cmd + Alt + S) nimedega „v1 visandist”, „v2 proportsioonid”,
   „v3 lõplik”. Iga versiooni kohta ekspordi PNG kausta `04-digitaalne/` (`v1.png`, `v2.png` …).
   Figma versiooniajalugu on kaitsmisel hea tõend, et tegid ise.

### Illustratoris (alternatiiv)
1. *File → Place* visandi foto → kihi seaded *Template* (läbipaistev, lukus).
2. Pliiats (**P**), kujundid, **Shape Builder** (Shift + M), *Pathfinder*-paneel.
3. Tekst kontuurideks: *Type → Create Outlines* (Shift + Ctrl/Cmd + O). Jooned: *Object → Expand*.
4. Salvesta `.ai` (*File → Save As*) ja ekspordi *File → Export → Export for Screens* (SVG + PNG).

## Samm 5 — Värvid (15 min)

Kasuta brändi paletti (kliendi eelisvärv ploomililla):

| Nimi | HEX | Kus |
|---|---|---|
| ploomililla (plum-500) | `#9B5BC4` | põhivärv, sümbol |
| plum-300 / plum-700 | `#C9A0E6` / `#622F83` | heledam / tumedam toon |
| bioluminestsents-roheline | `#3CF0B1` | väike aktsent (nt helendav täpp) |
| tume taust (abyss-900) | `#080B1D` | tumedale taustale variant |
| hele tekst | `#ECEAF7` | sõnamärk tumedal taustal |
| tume tekst (abyss-800) | `#0E1330` | sõnamärk heledal taustal |

## Samm 6 — Variandid (1 h)

Tee Figmas iga variandi jaoks eraldi raam **täpselt selle nimega** (nimi = failinimi ekspordil):

| Raami nimi | Mis see on |
|---|---|
| `nautilus-big-horizontal-dark` | sümbol + NAUTILUS + „SÜVAMERE UURIMISJAAM”, kõrvuti, tumedale taustale (hele tekst) |
| `nautilus-big-horizontal-light` | sama heledale taustale (tume tekst) |
| `nautilus-big-vertical-dark` / `-light` | sama, sümbol üleval ja tekst all |
| `nautilus-medium-horizontal-dark` / `-light` | **lihtsustatud** sümbol + NAUTILUS (ilma alapealkirjata) |
| `nautilus-small-dark` / `-light` | ainult sümbol (ikoon) — peab töötama 16 px suuruses |
| `nautilus-big-horizontal-black` / `-white` | ühevärviline must / valge |
| `nautilus-small-black` / `-white` | ikoon mustana / valgena |
| *(valikuline)* `favicon` | 128 × 128, ikoon tumedal ümarnurksel ruudul (kui puudub, teeb skript selle ise) |

Kasuta komponentide eksemplare (*instances*) ja muuda ainult värvi — siis on kõik variandid ühesugused.
Tee ka ülevaatepilt kõigist variantidest → `05-variandid/ylevaade.png`.

## Samm 7 — Kontrastitest (15 min)

1. Pane logo valgele, helelillale (`#F6EEFB`), ploomililla (`#7E40A6`) ja tumedale (`#080B1D`) taustale → `06-kontrastitest/`.
2. Kontrolli teksti ja tausta kontrasti: <https://webaim.org/resources/contrastchecker/>
   (tekst vähemalt **4,5 : 1**; suur tekst ja graafika vähemalt **3 : 1**).
3. Kirjuta tulemused PROTSESS.md tabelisse.

## Samm 8 — Eksport

- Vali kõik variandi-raamid → paremal *Export* → **SVG** (linnuke *Outline text* peal) → salvesta kausta `07-lopp/`.
- Lisaks PNG 2× (läbipaistev taust tuleb, kui raamil pole täidet: eemalda raami *Fill*).
- `.ai`: kui sul on Illustrator, ava lõplik SVG ja *Save As → .ai*. Kui ei ole, on algfail Figma `.fig` (*File → Save local copy*) — eksam lubab „.ai (või algfail)”.

## Samm 9 — Too logo projekti

Terminalis (kaustas `tools/`):

```bash
node import-own-logo.mjs --dry-run
```

See kontrollib, et kõik 12 kohustuslikku faili on olemas, tekst on kontuurides ja pikslipilte pole. Kui kõik on roheline:

```bash
node import-own-logo.mjs
```

Skript paneb sinu logo kausta `moodul1/logo/` (SVG, PNG, faviconid, kontrastitest), veebilehele ja back-endi päisesse.
Vanad AI-visandi failid tõstetakse kausta `moodul1/logo/_ai-visand/` (ausalt alles, märgistatud). Seejärel:

```bash
cd ../moodul3 && npm run build
```

```bash
cd ../moodul4 && npm run sync-assets
```

```bash
cd ../tools && npm run figma
```

Viimane käsk uuendab Figma pluginat; käivita see Figmas uuesti, et disainifailis oleks sinu logo.

## Samm 10 — Täida PROTSESS.md

Pane igasse lahtrisse oma foto või pilt ja paar lauset. See on sinu disainiprotsessi dokument kaitsmiseks.

---

## Kaitsmisel

Näita järjest: **visandite fotod → täpsustamine → Figma versiooniajalugu (v1 → v3) → variandid → kontrastitest → logo veebilehel.**
Ole valmis vastama: miks lettermark? Miks just see idee teiste seast? Miks see font? Kuidas logo 16 px suuruses töötab?
Mida muutsid visandi ja lõpliku vahel ja miks?
